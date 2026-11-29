import type { ButtonHTMLAttributes } from 'react'
import { tv } from '@/shared/lib/tv'

// 목록 위 선택 필터 — 30px 테두리 칩 하나로 통일한다. 탐색 필터 칩(Dropdown chip)과 같은 모양.
// 고르면 캐러멜 테두리 + 크림 면. 상태 표시(StatusLabel)는 픽셀 기호 띠라 칩과 겹치지 않는다.
const filterTabStyles = tv({
  base: 'focus-ring touch-target relative inline-flex h-[1.875rem] shrink-0 items-center gap-1 rounded-lg border px-2.5 text-xs whitespace-nowrap transition-colors',
  variants: {
    selected: {
      true: 'border-primary-500 bg-primary-50 font-bold text-neutral-850',
      false: 'border-neutral-300 bg-white font-semibold text-neutral-700 hover:bg-neutral-50',
    },
  },
  defaultVariants: { selected: false },
})

type FilterTabProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'style'> & {
  selected: boolean
  className?: never
  style?: never
}

const FilterTab = ({ selected, type = 'button', ...props }: FilterTabProps) => (
  <button
    {...props}
    type={type}
    aria-pressed={selected}
    className={filterTabStyles({ selected })}
  />
)

export { FilterTab, type FilterTabProps }
