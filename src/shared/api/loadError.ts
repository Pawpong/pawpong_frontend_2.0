import { isApiError } from './unwrap'

/** 상세 화면 안내 — gone: 없어졌거나 볼 수 없음 · auth: 로그인 필요 · failed: 잠깐 실패, 다시 시도 */
export type LoadErrorView = 'gone' | 'auth' | 'failed'

/**
 * 서버가 '볼 수 없다'고 확인한 상세 조회 결과. 오류로 던지지 않고 쿼리 값으로 저장한다 —
 * 오류로 두면 캐시에 예전 본문이 남아, 다음 응답이 500 이거나 좋아요 같은 패치가 캐시를 고치면
 * 판정이 사라지고 예전 본문이 다시 보였다.
 */
export interface Unavailable {
  kind: 'unavailable'
  view: Exclude<LoadErrorView, 'failed'>
  /** 글 상세 — 없는 글과 구분되는 '팔로워에게만 공개' */
  followersOnly?: boolean
}

export const isUnavailable = (data: unknown): data is Unavailable =>
  typeof data === 'object' && data !== null && 'kind' in data && data.kind === 'unavailable'

/** 모든 상세에 공통인 응답 — 401 은 로그인하면 풀리지만 값으로 둬야 다음 500·패치에 예전 본문이 돌아오지 않는다 */
const COMMON_VIEWS: Record<number, Unavailable['view']> = { 401: 'auth', 403: 'gone' }

/**
 * 상세 조회의 .catch 에 건다. 표에 있는 응답은 '볼 수 없음' 값으로 돌려주고,
 * 나머지(429·5xx·네트워크)는 그대로 던진다 — 잠깐일 수 있어 보이던 본문을 그대로 둔다.
 * @param goneStatuses 그 API 가 '없음'으로 주는 상태 코드. 예: 글 상세는 없는 글을 400 으로 준다 → [400, 404]
 */
export const toUnavailable = (goneStatuses: number[]) => {
  const views: Record<number, Unavailable['view']> = {
    ...COMMON_VIEWS,
    ...Object.fromEntries(goneStatuses.map((status) => [status, 'gone'])),
  }
  return (error: unknown): Unavailable => {
    const view = isApiError(error) && error.status !== undefined ? views[error.status] : undefined
    if (!view) throw error
    return { kind: 'unavailable', view }
  }
}

/**
 * 상세 쿼리의 값·오류 → 그릴 본문과 안내.
 * '볼 수 없음' 값이면 캐시에 예전 본문이 있어도 내리고, 오류(잠깐 실패)면 보이던 본문을 그대로 둔다.
 */
export const readLoadResult = <T>(
  data: T | Unavailable | undefined,
  error: unknown,
): { content: T | undefined; view: LoadErrorView | null } =>
  isUnavailable(data)
    ? { content: undefined, view: data.view }
    : { content: data, view: error ? 'failed' : null }
