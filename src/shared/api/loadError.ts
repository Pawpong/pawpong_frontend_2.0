import { isApiError } from './unwrap'

/**
 * 조회 실패를 응답 상태로만 나눈다. "없는 콘텐츠"인지는 여기서 정하지 않는다 —
 * 같은 '없음'을 API 마다 다르게 준다(글·분양·브리더 프로필은 400, 입양자 프로필·공지는 404,
 * 잘못된 ID 형식도 400). 그 해석은 화면이 엔드포인트별로 한다(loadErrorView 의 goneKinds).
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
 * @param goneKinds 이 화면의 API 가 '없음'으로 주는 종류. 예: 글 상세는 ['badRequest', 'notFound']
 */
export const loadErrorView = (
  error: unknown,
  goneKinds: readonly LoadErrorKind[],
): LoadErrorView => {
  const kind = classifyLoadError(error)
  if (goneKinds.includes(kind)) return 'gone'
  if (kind === 'auth' || kind === 'forbidden' || kind === 'busy') return kind
  return 'failed'
}

/** 이미 보이던 본문을 내려야 하는 응답 — 일시 실패(failed·busy)·세션 문제(auth)는 본문을 그대로 둔다 */
export const hidesLoadedContent = (view: LoadErrorView | null) =>
  view === 'gone' || view === 'forbidden'
