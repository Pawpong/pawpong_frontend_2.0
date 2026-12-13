import 'server-only'
import { AsyncLocalStorage } from 'node:async_hooks'
import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { QueryClient, dehydrate, type QueryFunction, type QueryKey } from '@tanstack/react-query'
import {
  apiClient,
  isApiError,
  isUnavailable,
  setServerTokenReader,
  type Unavailable,
} from '@/shared/api'

/** Query Factory 결과를 그대로 받는다. 서버에서는 키와 조회 함수만 쓴다 (staleTime 등은 브라우저 몫) */
export interface RequestQuery<T = unknown> {
  queryKey: QueryKey
  queryFn?: QueryFunction<T, QueryKey, never>
}

// 요청마다 따로 보관되는 토큰·앱 표시. 같은 순간에 들어온 다른 사용자의 요청과 섞이지 않는다.
const requestContext = new AsyncLocalStorage<{
  token: string | null
  appUserAgent: string | null
}>()
setServerTokenReader(() => requestContext.getStore()?.token ?? null)
// 앱(WebView) 방문이면 서버 조회도 앱 요청으로 보낸다 — 백엔드가 앱 공개 규칙(콘텐츠 이용 동의)을
// 앱이 직접 부를 때와 똑같이 적용한다. 안 넘기면 앱에서 가려야 할 글이 서버가 그린 화면에 실린다
apiClient.interceptors.request.use((config) => {
  const appUserAgent = requestContext.getStore()?.appUserAgent
  if (appUserAgent) config.headers['User-Agent'] = appUserAgent
  return config
})

// 백엔드가 느려도 메타데이터·본문이 끝없이 늘어지지 않게 끊는다. 못 받은 쿼리는 브라우저가 평소대로 받는다.
const REQUEST_TIMEOUT_MS = 3000

// 요청 하나에 하나씩. generateMetadata 와 페이지가 같은 캐시를 봐서 같은 조회를 두 번 보내지 않는다.
// 서버에서는 재시도하지 않는다 — 기다리는 동안 화면이 늦어질 뿐이고 브라우저가 다시 받는다.
const getRequestQueryClient = cache(
  () => new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } }),
)

// 판정은 requireAuth 와 같이 값으로 한다 (삭제된 쿠키가 빈 값으로 남는 경우가 있다)
const getRequestToken = cache(
  async () => (await cookies()).get('accessToken')?.value?.trim() || null,
)

const getAppUserAgent = cache(
  async () =>
    (await headers()).get('user-agent')?.match(/PawpongApp\/(?:iOS|Android)/)?.[0] ?? null,
)

// 같은 요청 안에서는 한 번 받은 결과를 그대로 쓴다(staleTime Infinity) — '볼 수 없음' 값은 브라우저에서
// 바로 다시 확인하도록 staleTime 이 0 이라, 그대로 두면 메타데이터와 페이지가 같은 조회를 두 번 보낸다
const fetchAs = async <T>(
  query: RequestQuery<T>,
  token: string | null,
  staleTime = Infinity,
): Promise<T> => {
  const appUserAgent = await getAppUserAgent()
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      requestContext.run({ token, appUserAgent }, () =>
        getRequestQueryClient().fetchQuery({ ...query, staleTime }),
      ),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('server query timeout')), REQUEST_TIMEOUT_MS)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}

const runQuery = async <T>(query: RequestQuery<T>, anonymousFallback = true): Promise<T> => {
  // 이 요청에서 이미 실패한 조회는 다시 보내지 않는다 (메타데이터에서 400 난 입양자 조회 등)
  const state = getRequestQueryClient().getQueryState<T>(query.queryKey)
  if (state?.status === 'error' && state.fetchStatus === 'idle') throw state.error
  // '로그인 필요' 값으로 끝난 조회도 같다 — 익명으로 다시 받아도 401 이면 반복하지 않는다
  const settled = state?.fetchStatus === 'idle' ? state.data : undefined
  if (isUnavailable(settled) && settled.view === 'auth') return settled
  const token = await getRequestToken()
  try {
    const data = await fetchAs(query, token)
    // 상세 쿼리는 401 을 오류 대신 '로그인 필요' 값으로 돌려준다 (toUnavailable)
    if (!(anonymousFallback && token && isUnavailable(data) && data.view === 'auth')) return data
  } catch (error) {
    if (!(anonymousFallback && token && isApiError(error) && error.status === 401)) throw error
  }
  // 만료된 토큰이면 익명으로 한 번 더 받는다. 서버는 토큰을 갱신하지 않으므로, 그대로 두면
  // 공개 글도 메타데이터가 '콘텐츠를 확인해 주세요' 로 나간다. 개인 값은 브라우저가 갱신 뒤 다시 받는다.
  // 받아 둔 '로그인 필요' 값을 지나치도록 staleTime 0 — 같이 온 요청은 진행 중인 조회를 함께 쓴다
  return fetchAs(query, null, 0)
}

/**
 * 이 요청 사용자의 토큰으로 받는다. 실패하거나 서버가 볼 수 없다고 하면(Unavailable) null.
 * 같은 요청의 화면 프리패치와 결과를 같이 쓴다
 */
export const fetchForRequest = <T>(query: RequestQuery<T | Unavailable>): Promise<T | null> =>
  runQuery(query)
    .then((data) => (isUnavailable(data) ? null : data))
    .catch(() => null)

/**
 * 첫 화면 쿼리를 받아 브라우저 캐시로 넘길 상태를 만든다.
 * 실패·시간 초과한 쿼리는 넘기지 않는다(dehydrate 기본값이 성공한 쿼리만 담는다).
 * loggedInQueries 는 로그인 요청에서만 받는다 (비로그인이면 어차피 401 이라 백엔드를 부르지 않는다).
 */
export const dehydrateForRequest = async (
  queries: RequestQuery[] = [],
  loggedInQueries: RequestQuery[] = [],
) => {
  const loggedIn = (await getRequestToken()) !== null
  await Promise.allSettled([
    ...queries.map((query) => runQuery(query)),
    // 로그인해야만 받는 값이라 토큰이 거절되면 익명으로 다시 부르지 않는다
    ...(loggedIn ? loggedInQueries.map((query) => runQuery(query, false)) : []),
  ])
  return dehydrate(getRequestQueryClient())
}
