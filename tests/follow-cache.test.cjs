const { test } = require('node:test')
const assert = require('node:assert/strict')
const { QueryClient } = require('@tanstack/react-query')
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

  useFollowUser().onSuccess({ followeeId: 'u1', followed: true }, 'u1')
  const following = (data) =>
    data.pages.flatMap((page) => page.items).map((item) => item.isFollowingAuthor)
  assert.deepEqual(following(client.getQueryData(feedKey)), [true, false, true])
  assert.equal(client.getQueryState(feedKey).isInvalidated, false)

  // 이미 팔로우 중이라 서버가 followed: false 를 줘도 화면은 최종 상태(팔로잉)다
  useFollowUser().onSuccess({ followeeId: 'u2', followed: false }, 'u2')
  assert.deepEqual(following(client.getQueryData(feedKey)), [true, true, true])

  useUnfollowUser().onSuccess({ followeeId: 'u1', unfollowed: true }, 'u1')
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
  useFollowUser().onSuccess({ followeeId: 'u1', followed: true }, 'u1')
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
