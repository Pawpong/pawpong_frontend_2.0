import { isApiError } from './unwrap'

/**
 * 조회 실패를 응답 상태로만 나눈다. "없는 콘텐츠"인지는 여기서 정하지 않는다 —
 * 같은 '없음'을 API 마다 다르게 준다(글·분양·브리더 프로필은 400, 입양자 프로필·공지는 404,
 * 잘못된 ID 형식도 400). 그 해석은 상세 쿼리가 엔드포인트별로 한다(toUnavailable 의 goneKinds).
 */
export type LoadErrorKind = 'notFound' | 'badRequest' | 'auth' | 'forbidden' | 'busy' | 'failed'

export const classifyLoadError = (error: unknown): LoadErrorKind => {
  if (!isApiError(error)) return 'failed'
  switch (error.status) {
    case 404:
      return 'notFound'
    case 400:
      return 'badRequest'
    case 401:
      return 'auth'
    case 403:
      return 'forbidden'
    case 429:
      return 'busy'
    default:
      return 'failed'
  }
}

/** 화면에 보일 안내 — gone: 없어졌거나 볼 수 없음(다시 시도해도 같다), failed·busy: 다시 시도 */
export type LoadErrorView = 'gone' | 'auth' | 'forbidden' | 'busy' | 'failed'

/**
 * 서버가 '볼 수 없다'고 확인한 상세 조회 결과. 오류로 던지지 않고 쿼리 값으로 저장한다 —
 * 오류로 두면 캐시에 예전 본문이 남아, 다음 응답이 500 이거나 좋아요 같은 패치가 캐시를 고치면
 * '없음' 판정이 사라지고 예전 본문이 다시 보였다.
 */
export interface Unavailable {
  kind: 'unavailable'
  /** auth — 로그인이 필요함(401). 로그인하면 계정 경계가 캐시를 비우고, 다시 열면 다시 확인한다 */
  view: 'gone' | 'forbidden' | 'auth'
  /** 글 상세 — 없는 글과 구분되는 '팔로워에게만 공개' */
  followersOnly?: boolean
}

export const isUnavailable = (data: unknown): data is Unavailable =>
  typeof data === 'object' && data !== null && 'kind' in data && data.kind === 'unavailable'

/**
 * 상세 조회의 .catch 에 건다. 이 API 가 '없음'으로 주는 응답(goneKinds)과 403·401 은 값으로 돌려주고,
 * 429·5xx·네트워크는 그대로 던진다 — 잠깐일 수 있어 보이던 본문을 그대로 둔다.
 * 401 도 값으로 두는 이유: 오류로 두면 캐시에 예전 본문이 남아 다음 500·캐시 패치에 다시 보인다.
 * @param goneKinds 예: 글 상세는 없는 글을 400 으로 준다 → ['badRequest', 'notFound']
 */
export const toUnavailable =
  (goneKinds: readonly LoadErrorKind[]) =>
  (error: unknown): Unavailable => {
    const kind = classifyLoadError(error)
    if (goneKinds.includes(kind)) return { kind: 'unavailable', view: 'gone' }
    if (kind === 'forbidden' || kind === 'auth') return { kind: 'unavailable', view: kind }
    throw error
  }

const errorView = (error: unknown): LoadErrorView => {
  const kind = classifyLoadError(error)
  return kind === 'auth' || kind === 'forbidden' || kind === 'busy' ? kind : 'failed'
}

/**
 * 상세 쿼리의 값·오류 → 그릴 본문과 안내.
 * - '볼 수 없음' 값이거나 로그인이 필요하면(401) 본문을 내린다 — 캐시에 예전 본문이 남아 있어도
 * - 일시 실패(5xx·네트워크·429)는 보이던 본문을 그대로 두고 안내만 한다
 */
export const readLoadResult = <T>(data: T | Unavailable | undefined, error: unknown) => {
  const view = isUnavailable(data) ? data.view : error ? errorView(error) : null
  const hidden = view === 'gone' || view === 'forbidden' || view === 'auth'
  return { content: hidden || isUnavailable(data) ? undefined : data, view }
}
