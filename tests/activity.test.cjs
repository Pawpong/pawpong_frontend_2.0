const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createElement } = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loadTypescript: load } = require('./helpers/load-typescript.cjs')

const fixtureSession = {
  token: 'fixture-session',
  generation: 1,
  ownerId: 'fixture-user',
  scope: 'fixture-scope',
}

const { ApiError } = load('src/shared/api/unwrap.ts')
const signal = new AbortController().signal

function activityApi({ request, token = () => 'fixture-session', current = () => true } = {}) {
  return load('src/entities/gamification/api/activity.api.ts', {
    '@/shared/api': {
      apiClient: { get: request },
      API_VERSION: '/v2',
      unwrap: (value) => value.data,
      ApiError,
    },
    '@/shared/api/unwrap': load('src/shared/api/unwrap.ts'),
    '@/shared/lib/authStateEvents': { notifyAuthStateChanged: () => {} },
    '@/shared/lib/authSessionRecovery': { refreshAuthSession: async () => {} },
    '../model/session': {
      isActivitySessionCurrent: (session) => current() && token() === session.token,
    },
  })
}

test('계정이 변경되면 늦게 도착한 이전 EXP 응답을 버린다', async () => {
  let token = 'first'
  const api = activityApi({ token: () => token })
  await assert.rejects(
    api.withActivitySession({ ...fixtureSession, token: 'first' }, async () => {
      token = 'second'
      return { totalExp: 100 }
    }),
    /계정이 변경/,
  )
  const missing = activityApi({ token: () => null })
  let requested = false
  await assert.rejects(
    missing.withActivitySession(fixtureSession, async () => {
      requested = true
    }),
    /로그인/,
  )
  assert.equal(requested, false)
})

test('도트 배지는 접근성 이름을 제공하고 커뮤니티에는 최대 세 개만 표시한다', () => {
  const pixel = load('src/entities/gamification/ui/PixelActivityBadge.tsx')
  const row = load('src/entities/gamification/ui/ActivityBadgeRow.tsx', {
    './PixelActivityBadge': pixel,
  })
  const html = renderToStaticMarkup(
    createElement(pixel.PixelActivityBadge, {
      badgeKey: 'first_step',
      title: '첫 발걸음',
      locked: true,
    }),
  )
  assert.match(html, /aria-label="첫 발걸음"/)
  assert.match(html, /crispEdges/)
  assert.match(html, /grayscale/)
  const badges = Array.from({ length: 5 }, (_, i) => ({
    key: String(i),
    title: `활동 ${i}`,
    description: '참여 기록',
    earnedAt: '2026-10-06',
  }))
  const rendered = renderToStaticMarkup(createElement(row.ActivityBadgeRow, { badges }))
  assert.equal((rendered.match(/<svg/g) ?? []).length, 3)
  assert.equal(renderToStaticMarkup(createElement(row.ActivityBadgeRow, { badges: [] })), '')
})

test('활동 설정은 백엔드에 바로 묻고 플래그를 그대로 쓴다 (Next 서버 함수를 거치지 않음)', async () => {
  const urls = []
  const api = activityApi({
    request: async (url) => {
      urls.push(url)
      return { data: { enabled: true, breederLevelPublic: true } }
    },
  })
  assert.deepEqual(await api.activityConfigOptions.queryFn({ signal }), {
    enabled: true,
    breederLevelPublic: true,
  })
  assert.deepEqual(urls, ['/v2/gamification/config'])
})

test('선택 배포 전 404는 비활성 설정으로 처리하고 config 오류는 화면 경계로 던지지 않는다', async () => {
  const api = activityApi({
    request: async () => {
      throw new ApiError('not deployed', 404)
    },
  })
  assert.deepEqual(await api.activityConfigOptions.queryFn({ signal }), {
    enabled: false,
    breederLevelPublic: false,
  })
  assert.equal(api.activityConfigOptions.throwOnError, false)
})

test('설정 조회 실패는 활동 UI를 열지 않는다 (쿼리 오류로 남겨 화면이 꺼진 것으로 본다)', async () => {
  const api = activityApi({
    request: async () => {
      throw new ApiError('unavailable', 503)
    },
  })
  await assert.rejects(api.activityConfigOptions.queryFn({ signal }), /unavailable/)
})

test('이전 세대의 활동 요청은 시작하거나 결과를 반영하지 않는다', async () => {
  let current = false
  let calls = 0
  const api = activityApi({ current: () => current })
  await assert.rejects(
    api.withActivitySession(fixtureSession, async () => {
      calls++
      return 100
    }),
    /로그인/,
  )
  assert.equal(calls, 0)
  current = true
  await assert.rejects(
    api.withActivitySession(fixtureSession, async () => {
      current = false
      return 100
    }),
    /계정이 변경/,
  )
})

test('내 활동 요청은 서버 점수와 keys 계약을 사용하고 AbortSignal을 전달한다', async () => {
  const calls = []
  const record = async (...args) => {
    calls.push(args)
    return { data: { totalExp: 100 } }
  }
  const api = load('src/entities/gamification/api/activity.api.ts', {
    '@/shared/api': {
      apiClient: { get: record, post: record, patch: record },
      API_VERSION: '/v2',
      unwrap: (r) => r.data,
    },
    '@/shared/api/unwrap': load('src/shared/api/unwrap.ts'),
    '@/shared/lib/authStateEvents': { notifyAuthStateChanged: () => {} },
    '@/shared/lib/authSessionRecovery': { refreshAuthSession: async () => {} },
    '../model/session': { isActivitySessionCurrent: () => true },
  })
  const signal = new AbortController().signal
  await api.getActivity(fixtureSession, signal)
  await api.synchronizeActivity(fixtureSession, signal)
  await api.displayActivityBadges(fixtureSession, ['first_step'], signal)
  assert.equal(calls[0][0], '/v2/gamification/me')
  assert.equal(calls[0][1].signal, signal)
  assert.deepEqual(calls[1].slice(0, 2), ['/v2/gamification/me/sync', {}])
  assert.equal(calls[1][2].signal, signal)
  assert.deepEqual(calls[2].slice(0, 2), [
    '/v2/gamification/me/display-badges',
    { keys: ['first_step'] },
  ])
  assert.equal(calls[2][2].signal, signal)
})

test('배지함은 획득한 배지만 선택하며 3개 한도에서 추가 선택을 막고 해제는 허용한다', () => {
  const { QueryClient, QueryClientProvider } = require('@tanstack/react-query')
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const badges = [
    'first_step',
    'first_story',
    'story_connector',
    'on_stage',
    'first_introduction',
    'hall_of_fame',
  ].map((key, i) => ({
    key,
    title: `활동 ${i}`,
    description: '<script>not HTML</script>',
    target: 1,
    progress: i < 4 ? 1 : 0,
    state: i < 4 ? 'earned' : i === 4 ? 'locked' : 'revoked',
    earnedAt: i < 4 ? '2026-10-06' : null,
  }))
  client.setQueryData(['gamification', 'private', fixtureSession.scope], {
    totalExp: 155,
    displayBadges: badges.slice(0, 3).map((b) => b.key),
    badges,
    history: [{ at: '2026-10-06', kind: 'comment', delta: -5, reason: 'revoked' }],
    updatedAt: '2026-10-06',
  })
  const { ActivityDashboard } = load('src/features/gamification/ui/ActivityDashboard.tsx', {
    '@/entities/gamification': {
      PixelActivityBadge: () => null,
      ActivityLevelBadge: () => null,
      ACTIVITY_LABELS: { comment: '댓글' },
    },
    '@/shared/ui': {
      Button: (props) => createElement('button', props),
      DetailLink: ({ href, label, className }) => createElement('a', { href, className }, label),
    },
    '@/shared/lib/fonts': { cafe24Proup: { className: '' } },
    '../lib/invalidateActivityViews': { invalidateActivityViews: async () => {} },
    './activity.module.css': { default: {} },
  })
  const html = renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client },
      createElement(ActivityDashboard, { session: fixtureSession }),
    ),
  )
  assert.equal((html.match(/aria-pressed="true"/g) ?? []).length, 3)
  assert.match(html, /aria-pressed="false" disabled=""/)
  assert.equal((html.match(/대표 배지로 쓰기/g) ?? []).length, 1)
  assert.match(html, /관련 활동 변경으로 회수됨/)
  assert.match(html, /-5 EXP/)
  assert.ok(!html.includes('<script>'))
  client.clear()
})

test('마이홈 활동 탭은 비활성·설정 오류·다른 계정 세션에서 개인 대시보드를 마운트하지 않는다', () => {
  const scenarios = [
    { config: { data: { enabled: false } }, session: fixtureSession, userId: 'fixture-user' },
    {
      config: { data: { enabled: true }, isError: true },
      session: fixtureSession,
      userId: 'fixture-user',
    },
    { config: { data: { enabled: true } }, session: null, userId: 'fixture-user' },
    { config: { data: { enabled: true } }, session: fixtureSession, userId: 'previous-account' },
    { config: { data: { enabled: true } }, session: fixtureSession, userId: undefined },
  ]
  const mount = (scenario, dashboard) =>
    load('src/features/gamification/ui/MyHomeActivity.tsx', {
      '@tanstack/react-query': { useQuery: () => scenario.config },
      '@/entities/gamification': { activityConfigOptions: {} },
      '../lib/useActivitySession': { useActivitySession: () => scenario.session },
      './ActivityDashboard': { ActivityDashboard: dashboard },
    }).MyHomeActivity
  for (const scenario of scenarios) {
    const MyHomeActivity = mount(scenario, () => {
      throw new Error('private dashboard must not mount')
    })
    assert.equal(
      renderToStaticMarkup(createElement(MyHomeActivity, { userId: scenario.userId })),
      '',
    )
  }
  const MyHomeActivity = mount(
    { config: { data: { enabled: true } }, session: fixtureSession },
    ({ session }) => createElement('p', null, `dashboard:${session.ownerId}`),
  )
  assert.equal(
    renderToStaticMarkup(createElement(MyHomeActivity, { userId: 'fixture-user' })),
    '<p>dashboard:fixture-user</p>',
  )
})

test('마이홈 이름 옆 내 레벨은 내 프로필 응답의 레벨을 그대로 그리고 나의 활동으로 이어지며 따로 조회하지 않는다', () => {
  const { MyLevelBadge } = load('src/features/gamification/ui/MyLevelBadge.tsx', {
    'next/link': {
      __esModule: true,
      default: ({ href, children }) => createElement('a', { href }, children),
    },
    '@/entities/gamification': {
      ActivityLevelBadge: ({ level }) => createElement('b', null, `Lv.${level.value}`),
    },
  })
  assert.equal(renderToStaticMarkup(createElement(MyLevelBadge, { level: null })), '')
  const html = renderToStaticMarkup(
    createElement(MyLevelBadge, { level: { value: 3, family: 'first_meeting' } }),
  )
  assert.match(html, /<a href="\/my-activity"><b>Lv\.3<\/b>/)
  assert.doesNotMatch(
    require('node:fs').readFileSync('src/features/gamification/ui/MyLevelBadge.tsx', 'utf8'),
    /useQuery|getActivity|activityConfigOptions/,
  )
})
test('글 목록에 실려 온 작성자 레벨은 알려진 계열일 때만 레벨 배지로 바꾼다', () => {
  const { toActivityLevel } = load('src/entities/gamification/model/levels.ts')
  assert.deepEqual(toActivityLevel({ value: 7, family: 'best_friend' }), {
    value: 7,
    family: 'best_friend',
  })
  assert.equal(toActivityLevel({ value: 7, family: 'unknown' }), null)
  assert.equal(toActivityLevel(null), null)
  assert.equal(toActivityLevel(undefined), null)
})

test('대표 배지를 바꾼 뒤 같은 글 상세를 다시 열면 예전 배지 대신 새로 받아 온다', async () => {
  const { QueryClient } = require('@tanstack/react-query')
  const client = new QueryClient()
  const root = (key) => ({ all: () => [key] })
  const { invalidateActivityViews } = load(
    'src/features/gamification/lib/invalidateActivityViews.ts',
    {
      '@/entities/adopter': { adopterQueries: root('adopter') },
      '@/entities/adoption': { adoptionQueries: root('adoption') },
      '@/entities/breeder': { breederQueries: root('breeder') },
      '@/entities/community': { communityQueries: root('community') },
      '@/entities/profile': { profileQueries: root('profile') },
    },
  )
  // 글 상세는 캐시가 살아 있는 동안 다시 열어도 새로 받지 않는다
  const openDetail = (badge) =>
    client.fetchQuery({
      queryKey: ['community', 'detail', 'post-1'],
      queryFn: () => ({ authorActivity: { badges: [{ key: badge }] } }),
      staleTime: 5 * 60_000,
    })
  await openDetail('old')
  assert.equal((await openDetail('new')).authorActivity.badges[0].key, 'old')

  await invalidateActivityViews(client)
  assert.equal((await openDetail('new')).authorActivity.badges[0].key, 'new')
  for (const key of ['profile', 'breeder', 'adopter', 'adoption']) {
    client.setQueryData([key, 'x'], 1)
  }
  await invalidateActivityViews(client)
  for (const key of ['profile', 'breeder', 'adopter', 'adoption']) {
    assert.equal(client.getQueryState([key, 'x']).isInvalidated, true, key)
  }
  client.clear()
})

const levelViews = (me) => {
  const root = (key) => ({ all: () => [key] })
  return load('src/features/gamification/lib/invalidateActivityViews.ts', {
    '@/entities/adopter': { adopterQueries: root('adopter') },
    '@/entities/adoption': { adoptionQueries: root('adoption') },
    '@/entities/breeder': { breederQueries: root('breeder') },
    '@/entities/community': { communityQueries: root('community') },
    '@/entities/profile': {
      profileQueries: {
        ...root('profile'),
        me: () => ({ queryKey: ['profile', 'me'], queryFn: me }),
      },
    },
  })
}
const freshFeed = (client) =>
  client.setQueryData(['community', 'feed'], { pages: [] }) &&
  (() => client.getQueryState(['community', 'feed']).isInvalidated)

test('내 점수가 바뀌는 저장 뒤에는 내 레벨이 실제로 바뀐 경우에만 레벨을 싣는 캐시를 갱신한다 (저장마다 피드를 다시 받지 않음)', async () => {
  const { QueryClient } = require('@tanstack/react-query')
  const level = (value) => ({ activity: { level: { value, family: 'first_meeting' } } })
  let server = level(2)
  let meFetches = 0
  const { refreshAfterActivity } = levelViews(async () => {
    meFetches += 1
    return server
  })
  const client = new QueryClient()

  // 비로그인(내 프로필 없음): 내 프로필을 새로 묻지 않는다
  let feedInvalidated = freshFeed(client)
  await refreshAfterActivity(client)
  assert.equal(client.getQueryData(['profile', 'me']), undefined)
  assert.equal(feedInvalidated(), false)

  client.setQueryData(['profile', 'me'], level(2))
  // 즐겨찾기·팔로우 목록처럼 레벨과 무관한 profile 캐시는 건드리지 않는다
  client.setQueryData(['profile', 'favoriteBreeders', 10], { pages: [] })
  await refreshAfterActivity(client)
  assert.equal(feedInvalidated(), false)
  assert.equal(client.getQueryState(['profile', 'favoriteBreeders', 10]).isInvalidated, false)
  assert.equal(meFetches, 1)

  // 레벨이 바뀌어도 내 프로필은 한 번만 받는다 (후속 갱신에서 그 키만 뺀다)
  server = level(3)
  meFetches = 0
  await refreshAfterActivity(client)
  assert.equal(feedInvalidated(), true)
  assert.equal(meFetches, 1)
  assert.equal(client.getQueryState(['profile', 'me']).isInvalidated, false)
  assert.equal(client.getQueryState(['profile', 'favoriteBreeders', 10]).isInvalidated, true)
  for (const key of ['breeder', 'adopter', 'adoption']) {
    client.setQueryData([key, 'x'], 1)
  }
  feedInvalidated = freshFeed(client)
  server = level(4)
  await refreshAfterActivity(client)
  for (const key of ['breeder', 'adopter', 'adoption']) {
    assert.equal(client.getQueryState([key, 'x']).isInvalidated, true, key)
  }
  client.clear()
})

test('나의 활동 진입 동기화는 레벨이나 대표 배지가 바뀐 경우에만 레벨을 싣는 캐시를 갱신한다', async () => {
  const { QueryClient } = require('@tanstack/react-query')
  const { refreshIfActivityChanged } = levelViews(async () => null)
  const client = new QueryClient()
  const view = (value, displayBadges = ['a']) => ({
    level: { value, family: 'first_meeting', nextValue: null, nextExp: null },
    displayBadges,
  })
  client.setQueryData(['profile', 'me'], {
    activity: { level: { value: 2, family: 'first_meeting' } },
  })
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

  let feedInvalidated = freshFeed(client)
  refreshIfActivityChanged(client, view(2), view(2))
  await flush()
  assert.equal(feedInvalidated(), false)

  refreshIfActivityChanged(client, view(2, ['b']), view(2))
  await flush()
  assert.equal(feedInvalidated(), true)

  feedInvalidated = freshFeed(client)
  client.setQueryData(['profile', 'me'], {
    activity: { level: { value: 2, family: 'first_meeting' } },
  })
  refreshIfActivityChanged(client, view(3), undefined)
  await flush()
  assert.equal(feedInvalidated(), true)
  client.clear()
})

test('활동이 바뀌는 곳은 공통 갱신 함수를 쓰고, 일반 저장 뒤 갱신은 상위 계층 브리지가 맡는다', () => {
  const fs = require('node:fs')
  const read = (file) => fs.readFileSync(file, 'utf8')
  const dashboard = read('src/features/gamification/ui/ActivityDashboard.tsx')
  assert.match(dashboard, /refreshIfActivityChanged\(client, synced, previous\)/)
  assert.match(dashboard, /void invalidateActivityViews\(client\)/)
  assert.match(
    read('src/features/gamification/ui/ActivityRefreshBridge.tsx'),
    /refreshAfterActivity\(client\)/,
  )
  assert.match(read('src/app/layout.tsx'), /<ActivityRefreshBridge \/>\s*<\/QueryProvider>/)
  // shared 는 활동 키를 직접 다루지 않는다
  assert.doesNotMatch(
    read('src/shared/lib/QueryProvider.tsx'),
    /'gamification'|\['profile'\]|getMutationCache/,
  )
})

test('나의 활동·내 레벨은 내 점수가 바뀌는 저장(meta.activity) 뒤에만 다시 받는다 (알림 읽음·팔로우·좋아요는 제외)', async (t) => {
  const { QueryClient } = require('@tanstack/react-query')
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const client = new QueryClient()
  const refreshed = []
  const { ActivityRefreshBridge } = load('src/features/gamification/ui/ActivityRefreshBridge.tsx', {
    react: { useEffect: (effect) => effect() },
    '@tanstack/react-query': { useQueryClient: () => client },
    '../lib/invalidateActivityViews': { refreshAfterActivity: async () => refreshed.push('me') },
  })
  ActivityRefreshBridge()
  const save = (meta) =>
    client
      .getMutationCache()
      .build(client, { mutationFn: async () => 'ok', meta })
      .execute()

  await save(undefined)
  t.mock.timers.tick(1500)
  assert.deepEqual(refreshed, [])

  await save({ activity: true })
  t.mock.timers.tick(1500)
  assert.deepEqual(refreshed, ['me'])

  // 저장한 사람 본인의 점수가 바뀌는 저장에만 붙인다 — 후기는 받은 브리더, 좋아요는 글 작성자의 점수다
  const fs = require('node:fs')
  const marked = (file, hook) => {
    const source = fs.readFileSync(file, 'utf8')
    const start = source.indexOf(`export const ${hook} `)
    const end = source.indexOf('export const ', start + 1)
    return /meta: \{ activity: true \}/.test(source.slice(start, end === -1 ? undefined : end))
  }
  for (const [file, hook] of [
    ['src/features/community/api/communityComment.mutations.ts', 'useCreateCommunityComment'],
    ['src/features/community/lib/useSubmitCommunityPostForm.ts', 'useSubmitCommunityPostForm'],
    ['src/features/pet-posting/api/pet-posting.mutations.ts', 'useCreatePetPosting'],
    ['src/features/profile/api/profile.mutations.ts', 'useUpdateMyProfile'],
    ['src/features/contest/api/contest.mutations.ts', 'useSubmitContestEntry'],
  ])
    assert.equal(marked(file, hook), true, hook)
  for (const [file, hook] of [
    ['src/features/adopter/api/adopter.mutations.ts', 'useCreateReview'],
    ['src/features/community/api/communityReaction.mutations.ts', 'useToggleCommunityPostLike'],
    ['src/features/profile/api/profile.mutations.ts', 'useFollowUser'],
    ['src/features/notification/api/notification.mutations.ts', 'useMarkAsRead'],
  ])
    assert.equal(marked(file, hook), false, hook)
  client.clear()
})
