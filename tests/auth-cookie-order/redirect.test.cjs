const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTypescript: load } = require('../helpers/load-typescript.cjs')
const { createBrowser, until } = require('./fixtures/browser.fixture.cjs')

test('이전 로그아웃 완료가 새 계정의 화면을 홈으로 이동시키지 않음', async () => {
  const browser = createBrowser(),
    tab = browser.tab()
  const scope = tab.load('src/shared/lib/authCookieScope.ts')
  const destinations = []
  let finished = false
  const { useLogoutAndRedirect } = load(
    'src/features/auth/lib/useLogoutAndRedirect.ts',
    {
      react: { useCallback: (callback) => callback },
      '@tanstack/react-query': { useQueryClient: () => ({ cancelQueries: async () => {} }) },
      '../api/auth.mutations': {
        useLogout: () => ({
          mutateAsync: async () => {
            finished = true
            throw new scope.AuthCookieSessionChangedError()
          },
          isPending: false,
        }),
      },
      '@/shared/lib/authCookieScope': scope,
    },
    { window: { location: { assign: (url) => destinations.push(url) } } },
  )
  useLogoutAndRedirect().logoutAndRedirect()
  await until(() => finished)
  await Promise.resolve()
  assert.deepEqual(destinations, [])
})

test('현재 계정의 서버 로그아웃 장애는 기존처럼 홈으로 복귀함', async () => {
  const browser = createBrowser(),
    tab = browser.tab()
  const destinations = []
  const { useLogoutAndRedirect } = load(
    'src/features/auth/lib/useLogoutAndRedirect.ts',
    {
      react: { useCallback: (callback) => callback },
      '@tanstack/react-query': { useQueryClient: () => ({ cancelQueries: async () => {} }) },
      '../api/auth.mutations': {
        useLogout: () => ({
          mutateAsync: async () => {
            throw new Error('합성 통신 오류')
          },
          isPending: false,
        }),
      },
      '@/shared/lib/authCookieScope': tab.load('src/shared/lib/authCookieScope.ts'),
    },
    { window: { location: { assign: (url) => destinations.push(url) } } },
  )
  useLogoutAndRedirect().logoutAndRedirect()
  await until(() => destinations.length > 0)
  assert.deepEqual(destinations, ['/'])
})

test('로그아웃 이동 직전에 진행 중인 조회를 취소해, 이동에 끊긴 요청이 Sentry 로 가지 않게 함', async () => {
  const browser = createBrowser(),
    tab = browser.tab()
  const steps = []
  const { useLogoutAndRedirect } = load(
    'src/features/auth/lib/useLogoutAndRedirect.ts',
    {
      react: { useCallback: (callback) => callback },
      '@tanstack/react-query': {
        useQueryClient: () => ({ cancelQueries: async () => steps.push('cancel') }),
      },
      '../api/auth.mutations': {
        useLogout: () => ({ mutateAsync: async () => steps.push('logout'), isPending: false }),
      },
      '@/shared/lib/authCookieScope': tab.load('src/shared/lib/authCookieScope.ts'),
    },
    { window: { location: { assign: (url) => steps.push(`assign ${url}`) } } },
  )
  useLogoutAndRedirect().logoutAndRedirect()
  await until(() => steps.length === 3)
  assert.deepEqual(steps, ['logout', 'cancel', 'assign /'])
})

test('취소한 조회는 나중에 요청이 끊겨도 QueryCache onError(Sentry 보고)로 가지 않음', async () => {
  const { QueryCache, QueryClient } = require('@tanstack/react-query')
  const reported = []
  const client = new QueryClient({
    queryCache: new QueryCache({ onError: (error) => reported.push(error) }),
    defaultOptions: { queries: { retry: false } },
  })
  let failRequest
  const pending = client.fetchQuery({
    queryKey: ['profile', 'me'],
    queryFn: () => new Promise((_, reject) => (failRequest = reject)),
  })
  pending.catch(() => {})
  await client.cancelQueries()
  failRequest(new Error('ERR_NETWORK'))
  await new Promise((resolve) => setTimeout(resolve, 0))
  assert.deepEqual(reported, [])
})
