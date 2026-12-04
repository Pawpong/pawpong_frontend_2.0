const { test } = require('node:test')
const assert = require('node:assert/strict')
const { QueryClient, InfiniteQueryObserver } = require('@tanstack/react-query')
const { loadTypescript } = require('./helpers/load-typescript.cjs')

// 훅은 옵션만 돌려주게 바꿔 성공 처리(onSuccess)를 실제 QueryClient 에 바로 돌린다
const loadFollowMutations = (client) => {
  const reactQuery = require('@tanstack/react-query')
  return loadTypescript('src/features/profile/api/profile.mutations.ts', {
    '@tanstack/react-query': {
      ...reactQuery,
      useMutation: (options) => options,
      useQueryClient: () => client,
      useIsMutating: () => 0,
    },
    '@/entities/breeder': {
      breederQueries: { publicProfile: (id) => ({ queryKey: ['breeder', 'public-profile', id] }) },
    },
    '@/entities/adopter': {
      adopterQueries: { publicProfile: (id) => ({ queryKey: ['adopter', 'public-profile', id] }) },
    },
    '@/entities/community': { communityQueries: { all: () => ['community'] } },
    '@/entities/profile': {
      profileQueries: {
        all: () => ['profile'],
        me: () => ({ queryKey: ['profile', 'me'] }),
        followListKey: (segment, userId) => ['profile', segment, userId],
      },
      updateMyProfile: async () => {},
    },
    '@/shared/lib/patchCachedItem': loadTypescript('src/shared/lib/patchCachedItem.ts'),
    './profile.api': {},
  })
}

const card = (postId, authorId) => ({ postId, authorId, isFollowingAuthor: false })
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

test('피드에서 팔로우하면 그 작성자 카드만 바꾸고 피드는 다시 받지 않는다', async () => {
  const client = new QueryClient()
  const feedKey = ['community', 'posts', 'latest']
  client.setQueryData(feedKey, {
    pages: [{ items: [card('p1', 'u1'), card('p2', 'u2')] }, { items: [card('p3', 'u1')] }],
    pageParams: [1, 2],
  })
  client.setQueryData(['profile', 'me'], { userId: 'me' })
  const { useFollowUser, useUnfollowUser } = loadFollowMutations(client)

  await useFollowUser().onSuccess({ followeeId: 'u1', followed: true }, 'u1')
  const following = (data) =>
    data.pages.flatMap((page) => page.items).map((item) => item.isFollowingAuthor)
  assert.deepEqual(following(client.getQueryData(feedKey)), [true, false, true])
  assert.equal(client.getQueryState(feedKey).isInvalidated, false)

  // 이미 팔로우 중이라 서버가 followed: false 를 줘도 화면은 최종 상태(팔로잉)다
  await useFollowUser().onSuccess({ followeeId: 'u2', followed: false }, 'u2')
  assert.deepEqual(following(client.getQueryData(feedKey)), [true, true, true])

  await useUnfollowUser().onSuccess({ followeeId: 'u1', unfollowed: true }, 'u1')
  assert.deepEqual(following(client.getQueryData(feedKey)), [false, true, false])
  client.clear()
})

test('닫혀 있던 대상 공개 홈은 버튼 상태를 바로 고치고 팔로워 수는 지금 다시 받는다', async () => {
  const client = new QueryClient()
  const adopterKey = ['adopter', 'public-profile', 'u1']
  let served = { userId: 'u1', isFollowing: false, followerCount: 3 }
  // 화면을 떠나 관찰자가 없는(닫힌) 캐시 — 무효화만 하면 refetchOnMount: false 인 홈이 예전 값을 그대로 쓴다
  await client.prefetchQuery({ queryKey: adopterKey, queryFn: async () => served })
  // 공개 홈은 브리더로 먼저 물어봐 입양자면 데이터 없는 실패 캐시가 남는다 — 이건 다시 묻지 않는다
  let breederCalls = 0
  await client
    .prefetchQuery({
      queryKey: ['breeder', 'public-profile', 'u1'],
      queryFn: async () => {
        breederCalls += 1
        throw new Error('not a breeder')
      },
      retry: false,
    })
    .catch(() => {})
  client.setQueryData(['profile', 'me'], { userId: 'me' })
  for (const key of [
    ['profile', 'favoriteBreeders', 10],
    ['profile', 'followers', 'u1', 20],
    ['profile', 'followings', 'me', 20],
    ['profile', 'followings', 'u9', 20],
  ])
    client.setQueryData(key, { pages: [] })

  served = { userId: 'u1', isFollowing: true, followerCount: 4 }
  const { useFollowUser } = loadFollowMutations(client)
  await useFollowUser().onSuccess({ followeeId: 'u1', followed: true }, 'u1')
  assert.equal(client.getQueryData(adopterKey).isFollowing, true)
  await flush()
  assert.equal(client.getQueryData(adopterKey).followerCount, 4)
  assert.equal(breederCalls, 1)

  const invalidated = (key) => client.getQueryState(key).isInvalidated
  assert.equal(invalidated(['profile', 'me']), true)
  assert.equal(invalidated(['profile', 'followers', 'u1', 20]), true)
  assert.equal(invalidated(['profile', 'followings', 'me', 20]), true)
  assert.equal(invalidated(['profile', 'followings', 'u9', 20]), false)
  assert.equal(invalidated(['profile', 'favoriteBreeders', 10]), false)
  client.clear()
})

test('다음 쪽을 받는 중에 팔로우가 끝나도 그 응답이 팔로잉 표시를 되돌리지 않는다', async () => {
  const client = new QueryClient()
  const feedKey = ['community', 'posts', 'latest']
  let server = false
  let release
  const observer = new InfiniteQueryObserver(client, {
    queryKey: feedKey,
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < 2 ? last.page + 1 : undefined),
    queryFn: async ({ pageParam }) => {
      // 2쪽은 팔로우 전에 떠난 요청 — 응답은 팔로우 전 값이다
      const followed = server
      if (pageParam === 2 && !release) await new Promise((resolve) => (release = resolve))
      return {
        page: pageParam,
        items: [{ ...card(`p${pageParam}`, 'u1'), isFollowingAuthor: followed }],
      }
    },
  })
  const unsubscribe = observer.subscribe(() => {})
  await observer.refetch()
  // 진행 중인 다음 쪽 요청은 끝날 때 "시작 시점의 쪽들 + 새 쪽"으로 저장해 그 사이의 패치를 덮는다
  const pending = observer.fetchNextPage()
  await flush()

  server = true
  await loadFollowMutations(client).useFollowUser().onSuccess({ followed: true }, 'u1')
  release?.()
  await pending
  const following = () =>
    client
      .getQueryData(feedKey)
      .pages.flatMap((page) => page.items)
      .map((item) => item.isFollowingAuthor)
  assert.deepEqual(following(), [true])
  // 끊긴 다음 쪽은 무한 스크롤 트리거가 다시 부른다 — 새로 받은 쪽은 서버의 최신 값
  await observer.fetchNextPage()
  assert.deepEqual(following(), [true, true])
  unsubscribe()
  client.clear()
})

test('팔로워를 삭제하면 내 팔로잉 목록도 다시 받아 그 사람의 맞팔 표시를 끈다', async () => {
  const client = new QueryClient()
  client.setQueryData(['profile', 'me'], { userId: 'me' })
  for (const key of [
    ['profile', 'followers', 'me', 20],
    ['profile', 'followings', 'me', 20],
    ['profile', 'followings', 'u1', 20],
    ['profile', 'favoriteBreeders', 10],
  ])
    client.setQueryData(key, { pages: [] })

  loadFollowMutations(client).useRemoveFollower().onSuccess({ removed: true }, 'u1')
  const invalidated = (key) => client.getQueryState(key).isInvalidated
  assert.equal(invalidated(['profile', 'followers', 'me', 20]), true)
  assert.equal(invalidated(['profile', 'followings', 'me', 20]), true)
  assert.equal(invalidated(['profile', 'followings', 'u1', 20]), true)
  assert.equal(invalidated(['profile', 'favoriteBreeders', 10]), false)
  client.clear()
})
