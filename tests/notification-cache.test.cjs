const { test } = require('node:test')
const assert = require('node:assert/strict')
const { QueryClient, InfiniteQueryObserver } = require('@tanstack/react-query')
const { loadTypescript } = require('./helpers/load-typescript.cjs')

const listKey = (isRead) => ['notification', 'list', isRead]
const countKey = ['notification', 'unread-count', 'me']

// 훅은 옵션만 돌려주게 바꿔 성공 처리(onSuccess)를 실제 QueryClient 에 바로 돌린다
const loadNotificationMutations = (client) =>
  loadTypescript('src/features/notification/api/notification.mutations.ts', {
    '@tanstack/react-query': {
      ...require('@tanstack/react-query'),
      useMutation: (options) => options,
      useQueryClient: () => client,
    },
    '@/entities/notification': {
      notificationQueries: {
        all: () => ['notification'],
        listsAll: () => ['notification', 'list'],
        listKey,
        unreadCount: () => ({ queryKey: countKey }),
      },
    },
    './notification.api': {},
  })

// 서버 흉내 — 쪽 번호(page)로 자르는 목록
const pagedServer = (ids, size) => {
  const server = { ids: [...ids], calls: 0 }
  server.queryFn = async ({ pageParam }) => {
    server.calls += 1
    const start = (pageParam - 1) * size
    return {
      items: server.ids
        .slice(start, start + size)
        .map((id) => ({ notificationId: id, isRead: false })),
      pagination: { currentPage: pageParam, hasNextPage: start + size < server.ids.length },
    }
  }
  return server
}
const observe = (client, queryKey, server) =>
  new InfiniteQueryObserver(client, {
    queryKey,
    queryFn: server.queryFn,
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.pagination.hasNextPage ? last.pagination.currentPage + 1 : undefined,
  })
const ids = (client, queryKey) =>
  client
    .getQueryData(queryKey)
    .pages.flatMap((page) => page.items)
    .map((item) => item.notificationId)

test('전체 목록에서 읽으면 그 줄의 읽음 표시만 바꾸고 목록은 다시 받지 않는다 — 안 읽은 개수만 다시 받는다', async () => {
  const client = new QueryClient()
  const allKey = [...listKey(undefined), undefined, 20]
  const server = pagedServer(['n1', 'n2'], 20)
  await client.prefetchInfiniteQuery({ ...observe(client, allKey, server).options })
  client.setQueryData(countKey, 2)
  const calls = server.calls

  loadNotificationMutations(client)
    .useMarkAsRead()
    .onSuccess({ notificationId: 'n1', isRead: true, readAt: '2026-12-04T00:00:00Z' }, 'n1')
  const rows = client.getQueryData(allKey).pages[0].items
  assert.deepEqual(
    rows.map((item) => [item.notificationId, item.isRead, item.readAt]),
    [
      ['n1', true, '2026-12-04T00:00:00Z'],
      ['n2', false, undefined],
    ],
  )
  assert.equal(server.calls, calls)
  assert.equal(client.getQueryState(allKey).isInvalidated, false)
  assert.equal(client.getQueryState(countKey).isInvalidated, true)
  client.clear()
})

test('끝까지 받은 목록에서 지우면 그 줄만 빼고 다시 받지 않는다', async () => {
  const client = new QueryClient()
  const key = [...listKey(false), undefined, 20]
  const server = pagedServer(['n1', 'n2', 'n3'], 20)
  await client.prefetchInfiniteQuery({ ...observe(client, key, server).options })
  const calls = server.calls

  loadNotificationMutations(client).useDeleteNotification().onSuccess(undefined, 'n2')
  assert.deepEqual(ids(client, key), ['n1', 'n3'])
  assert.equal(server.calls, calls)
  client.clear()
})

test('더 받을 쪽이 남은 목록에서 지우면 쪽 경계를 다시 맞춰 다음 쪽에서 한 줄도 건너뛰지 않는다', async () => {
  const client = new QueryClient()
  const key = [...listKey(undefined), undefined, 3]
  // 쪽당 3개: 1,2,3 을 본 뒤 1 을 지우면 서버의 새 첫 쪽은 2,3,4 — 그대로 2쪽을 받으면 5,6 이 와 4 를 못 본다
  const server = pagedServer(['1', '2', '3', '4', '5', '6'], 3)
  const observer = observe(client, key, server)
  const unsubscribe = observer.subscribe(() => {})
  await observer.refetch()
  assert.deepEqual(ids(client, key), ['1', '2', '3'])

  server.ids = server.ids.filter((id) => id !== '1')
  loadNotificationMutations(client).useDeleteNotification().onSuccess(undefined, '1')
  assert.deepEqual(ids(client, key), ['2', '3'])
  // 다시 맞추는 중에 목록 끝이 보여도 트리거는 끝나길 기다린 뒤 새 쪽 번호로 이어 받는다
  await observer.fetchNextPage({ cancelRefetch: false })
  assert.deepEqual(ids(client, key), ['2', '3', '4'])
  await observer.fetchNextPage({ cancelRefetch: false })
  assert.deepEqual(ids(client, key), ['2', '3', '4', '5', '6'])
  unsubscribe()
  client.clear()
})

test('안 읽음 목록(헤더 팝업)에서 읽으면 줄이 빠지고 읽음 목록은 다음에 새로 받는다', async () => {
  const client = new QueryClient()
  const unreadKey = [...listKey(false), undefined, 20]
  const readKey = [...listKey(true), undefined, 20]
  await client.prefetchInfiniteQuery({
    ...observe(client, unreadKey, pagedServer(['n1', 'n2'], 20)).options,
  })
  await client.prefetchInfiniteQuery({ ...observe(client, readKey, pagedServer([], 20)).options })

  loadNotificationMutations(client)
    .useMarkAsRead()
    .onSuccess({ notificationId: 'n1', isRead: true, readAt: 'now' }, 'n1')
  assert.deepEqual(ids(client, unreadKey), ['n2'])
  assert.equal(client.getQueryState(readKey).isInvalidated, true)
  client.clear()
})
