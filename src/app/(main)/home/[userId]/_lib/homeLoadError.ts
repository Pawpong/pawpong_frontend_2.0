import type { LoadErrorKind, LoadErrorView } from '@/shared/api'

/** 이미 확인된 프로필을 다시 받을 때 '없는 홈'으로 볼 응답 — 입양자 공개 프로필은 404, 브리더는 400 (운영 실측) */
export const ADOPTER_HOME_GONE: readonly LoadErrorKind[] = ['notFound']
export const BREEDER_HOME_GONE: readonly LoadErrorKind[] = ['badRequest', 'notFound']

export const homeLoadErrorProps = (
  userId: string,
  view: LoadErrorView,
  retry: () => void,
  isRetrying: boolean,
) => ({
  view,
  goneMessage: '찾을 수 없는 홈이에요.',
  exit: { label: '탐색으로 가기', href: '/explore' },
  failedMessage: '프로필을 불러오지 못했어요.',
  onRetry: retry,
  isRetrying,
  returnUrl: `/home/${userId}`,
})

/** 본문 대신 그릴 때의 높이 — 상단 바(3.5rem)를 뺀 화면 */
export const HOME_LOAD_ERROR_CLASS = 'min-h-[calc(100dvh-3.5rem)]'
/** 보이던 홈 위에 작게 */
export const HOME_LOAD_ERROR_INLINE_CLASS = 'page-shell mt-4 flex flex-wrap items-center gap-3'
