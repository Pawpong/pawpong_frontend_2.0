const { test } = require('node:test')
const assert = require('node:assert/strict')
const query = require('@tanstack/react-query')
const { loadTypescript } = require('./helpers/load-typescript.cjs')

// 실패한 요청은 그 항목의 변경분만 되돌린다 — 동시에 성공한 다른 항목은 유지돼야 한다.

const patchCachedItem = loadTypescript('src/shared/lib/patchCachedItem.ts')
const nativeStack = { postStackChange() {}, subscribeStackChanges: () => () => {} }

function deferred() {
  let resolve, reject
  const promise = new Promise((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

async function until(predicate) {
  for (let i = 0; i < 30; i++) {
    if (predicate()) return
    await new Promise(setImmediate)
  }
  assert.fail('mutation did not reach the expected state')
}

/** 실제 QueryClient 위에서 훅의 useMutation 을 MutationObserver 로 돌리고, 요청 Promise 를 모은다. */
function createClient() {
  const client = new query.QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } },
  })
  const settled = []
  const reactQuery = {
    ...query,
    useQueryClient: () => client,
    useMutation: (options) => {
      const observer = new query.MutationObserver(client, options)
      const run = (variables) => {
        const request = observer.mutate(variables)
        settled.push(request.catch(() => undefined))
        return request
      }
      return { mutateAsync: run, mutate: run, isPending: false }
    },
  }
  return { client, reactQuery, settleAll: () => Promise.all(settled) }
}

function setupAdoption(api) {
  const { client, reactQuery, settleAll } = createClient()
  const hooks = loadTypescript('src/features/adoption/api/adoption.mutations.ts', {
    react: { useEffect() {}, useRef: (current) => ({ current }) },
    '@tanstack/react-query': reactQuery,
    '@/entities/adoption': {
      adoptionQueries: {
        all: () => ['adoption'],
        myFavoritesAll: () => ['adoption', 'favorites'],
        favoritesPage: (status, page, pageSize) => ({
          queryKey: ['adoption', 'favorites-page', status, page, pageSize],
          queryFn: () => assert.fail('backfill is not expected'),
        }),
      },
    },
    '@/shared/lib/patchCachedItem': patchCachedItem,
    '@/shared/lib/nativeStack': nativeStack,
    './adoption.api': { addAdoptionFavorite: api, removeAdoptionFavorite: api },
  })
  return { client, settleAll, ...hooks }
}

const pet = (petId, isFavorited = false) => ({ petId, isFavorited, favoriteCount: 3 })
const favoritePages = (items) => ({
  pages: [
    {
      items,
      pagination: {
        currentPage: 1,
        pageSize: 20,
        totalItems: items.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    },
  ],
  pageParams: [1],
})

test('분양 찜: B 실패가 동시에 성공한 A 의 찜 상태를 지우지 않는다', async () => {
  const requests = { a: deferred(), b: deferred() }
  const { client, settleAll, useToggleAdoptionFavorite } = setupAdoption(
    (petId) => requests[petId].promise,
  )
  const list = ['adoption', 'list', {}]
  const detail = ['adoption', 'detail', 'a']
  client.setQueryData(list, { items: [pet('a'), pet('b')] })
  client.setQueryData(detail, pet('a'))
  try {
    useToggleAdoptionFavorite('b', false).toggleFavorite()
    await until(() => client.getQueryData(list).items[1].isFavorited)
    useToggleAdoptionFavorite('a', false).toggleFavorite()
    await until(() => client.getQueryData(list).items[0].isFavorited)
    requests.a.resolve({ petId: 'a', favoriteCount: 4 })
    await new Promise(setImmediate)
    requests.b.reject(new Error('network unavailable'))
    await settleAll()
    assert.deepEqual(client.getQueryData(list).items, [
      { petId: 'a', isFavorited: true, favoriteCount: 4 },
      { petId: 'b', isFavorited: false, favoriteCount: 3 },
    ])
    assert.deepEqual(client.getQueryData(detail), {
      petId: 'a',
      isFavorited: true,
      favoriteCount: 4,
    })
  } finally {
    client.clear()
  }
})

test('분양 찜 해제 실패: 그 항목만 관심 목록의 원래 자리로 돌아오고 개수도 복구된다', async () => {
  const requests = { a: deferred(), b: deferred() }
  const { client, settleAll, useToggleAdoptionFavorite } = setupAdoption(
    (petId) => requests[petId].promise,
  )
  const favorites = ['adoption', 'favorites', 'available', 20]
  client.setQueryData(favorites, favoritePages([pet('a', true), pet('b', true), pet('c', true)]))
  const ids = () => client.getQueryData(favorites).pages[0].items.map((item) => item.petId)
  const totalItems = () => client.getQueryData(favorites).pages[0].pagination.totalItems
  try {
    useToggleAdoptionFavorite('b', true).toggleFavorite()
    await until(() => ids().length === 2)
    useToggleAdoptionFavorite('a', true).toggleFavorite()
    await until(() => ids().length === 1)
    requests.a.resolve({ petId: 'a', favoriteCount: 2 })
    await new Promise(setImmediate)
    requests.b.reject(new Error('network unavailable'))
    await settleAll()
    assert.deepEqual(ids(), ['b', 'c'])
    assert.equal(totalItems(), 2)
    assert.deepEqual(client.getQueryData(favorites).pages[0].items[0], pet('b', true))
  } finally {
    client.clear()
  }
})

test('분양 찜 해제 실패만 있으면 관심 목록이 처음 그대로 돌아온다', async () => {
  const { client, settleAll, useToggleAdoptionFavorite } = setupAdoption(async () => {
    throw new Error('network unavailable')
  })
  const favorites = ['adoption', 'favorites', 'available', 20]
  const original = favoritePages([pet('a', true), pet('b', true), pet('c', true)])
  client.setQueryData(favorites, original)
  try {
    useToggleAdoptionFavorite('b', true).toggleFavorite()
    await settleAll()
    assert.deepEqual(client.getQueryData(favorites), original)
  } finally {
    client.clear()
  }
})

function setupCommunity(api) {
  const { client, reactQuery, settleAll } = createClient()
  const hooks = loadTypescript('src/features/community/api/communityReaction.mutations.ts', {
    '@tanstack/react-query': reactQuery,
    '@/entities/community': {
      communityQueries: {
        all: () => ['community'],
        myLikedAll: () => ['community', 'liked'],
        myBookmarksAll: () => ['community', 'bookmarks'],
      },
    },
    '@/shared/lib/patchCachedItem': patchCachedItem,
    './community.api': {
      likeCommunityPost: (postId) => api('like', postId),
      unlikeCommunityPost: (postId) => api('unlike', postId),
      bookmarkCommunityPost: (postId) => api('bookmark', postId),
      unbookmarkCommunityPost: (postId) => api('unbookmark', postId),
    },
  })
  return { client, settleAll, ...hooks }
}

const post = (postId) => ({ postId, isLiked: false, likeCount: 5, isSaved: false, saveCount: 2 })

test('커뮤니티 좋아요: B 실패가 동시에 성공한 A 의 좋아요를 지우지 않는다', async () => {
  const requests = { a: deferred(), b: deferred() }
  const { client, settleAll, useToggleCommunityPostLike } = setupCommunity(
    (_action, postId) => requests[postId].promise,
  )
  const feed = ['community', 'posts', {}]
  client.setQueryData(feed, { items: [post('a'), post('b')] })
  try {
    useToggleCommunityPostLike('b', false).toggleLike()
    await until(() => client.getQueryData(feed).items[1].isLiked)
    useToggleCommunityPostLike('a', false).toggleLike()
    await until(() => client.getQueryData(feed).items[0].isLiked)
    requests.a.resolve({})
    await new Promise(setImmediate)
    requests.b.reject(new Error('network unavailable'))
    await settleAll()
    assert.deepEqual(client.getQueryData(feed).items, [
      { ...post('a'), isLiked: true, likeCount: 6 },
      post('b'),
    ])
  } finally {
    client.clear()
  }
})

test('커뮤니티 저장 실패가 같은 글의 동시 좋아요 성공을 지우지 않는다', async () => {
  const requests = { like: deferred(), bookmark: deferred() }
  const { client, settleAll, useToggleCommunityPostLike, useToggleCommunityPostBookmark } =
    setupCommunity((action) => requests[action].promise)
  const detail = ['community', 'detail', 'a']
  client.setQueryData(detail, post('a'))
  try {
    useToggleCommunityPostBookmark('a', false).toggleBookmark()
    await until(() => client.getQueryData(detail).isSaved)
    useToggleCommunityPostLike('a', false).toggleLike()
    await until(() => client.getQueryData(detail).isLiked)
    requests.like.resolve({})
    await new Promise(setImmediate)
    requests.bookmark.reject(new Error('network unavailable'))
    await settleAll()
    assert.deepEqual(client.getQueryData(detail), { ...post('a'), isLiked: true, likeCount: 6 })
  } finally {
    client.clear()
  }
})
