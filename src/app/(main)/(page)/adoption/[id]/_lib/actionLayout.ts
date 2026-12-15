import { cn } from '@/shared/lib/cn'

// 배경은 화면 끝까지, 버튼은 홈 표시줄 위까지. 본문의 마지막 항목에도 같은 여백을 둔다.
export const FIXED_ACTION_BAR =
  'fixed inset-x-0 bottom-0 z-10 justify-center bg-white page-inset-x pt-4 pb-[calc(1rem+var(--safe-bottom))] tab:justify-end tab:gap-[1.25rem] tab:pt-3 tab:pb-[calc(0.75rem+var(--safe-bottom))]'

/** 하단 CTA·오너 바의 버튼 폭 — 레일(inline) 안에서는 컬럼 폭을 그대로 쓰고, 고정 바에서만 시안의 최대 폭을 지킨다 */
export const getActionLayout = (isInline: boolean) =>
  cn('flex min-w-0 flex-1', !isInline && 'max-w-[18.5625rem] tab:max-w-[16.125rem]')
