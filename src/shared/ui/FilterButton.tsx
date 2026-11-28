import type { ButtonHTMLAttributes } from 'react'
import { FilterIcon } from '@/shared/assets'
import { IconButton } from './IconButton'

type FilterButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'aria-label' | 'className' | 'style' | 'children'
> & {
  /** 화면 낭독기 이름 — 걸린 개수가 있으면 뒤에 붙여 읽는다 */
  label: string
  /** 기본값에서 바꾼 조건 개수 (0 이면 숫자를 숨긴다) */
  count: number
}

/**
 * 목록 조건을 여는 필터 아이콘 버튼 — 커뮤니티 세부 조건·탐색 필터 공통.
 * 정사각 아이콘 버튼(40px)에 22px 아이콘 — 옆 목록 개수 글자(TEXT.meta)와 같은 neutral-700, 걸린 개수는 아이콘 오른쪽 위 배지로 얹어 버튼 폭이 변하지 않는다.
 */
const FilterButton = ({ label, count, ...props }: FilterButtonProps) => (
  <IconButton
    tone="neutral"
    size="md"
    aria-label={count > 0 ? `${label}, ${count}개 적용됨` : label}
    {...props}
  >
    <FilterIcon className="size-5.5 text-neutral-700" />
    {count > 0 && (
      <span
        aria-hidden
        className="absolute top-0.5 right-0.5 flex size-4 items-center justify-center rounded-full bg-primary-700 text-[0.625rem] leading-none font-semibold text-white"
      >
        {count}
      </span>
    )}
  </IconButton>
)

export { FilterButton, type FilterButtonProps }
