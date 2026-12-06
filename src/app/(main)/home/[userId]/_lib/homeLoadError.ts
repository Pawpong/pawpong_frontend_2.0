import type { LoadErrorView } from '@/shared/api'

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

/** 보이던 홈 위에 작게 */
export const HOME_LOAD_ERROR_INLINE_CLASS = 'page-shell mt-4 flex flex-wrap items-center gap-3'
