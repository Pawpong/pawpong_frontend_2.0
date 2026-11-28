import Image from 'next/image'
import { Button, type ButtonProps } from './Button'

type FilterButtonProps = Omit<ButtonProps, 'intent' | 'size' | 'width' | 'children'> & {
  /** 화면 낭독기 이름 — 걸린 개수가 있으면 뒤에 붙여 읽는다 */
  label: string
  /** 기본값에서 바꾼 조건 개수 (0 이면 숫자를 숨긴다) */
  count: number
}

/**
 * 목록 조건을 여는 필터 아이콘 버튼 — 커뮤니티 세부 조건·탐색 필터 공통.
 * 테두리 없는 아이콘 버튼이라 옆 정렬(글자 버튼)·검색창과 무게가 겹치지 않는다.
 */
const FilterButton = ({ label, count, ...props }: FilterButtonProps) => (
  <Button
    intent="ghost"
    size="sm"
    aria-label={count > 0 ? `${label}, ${count}개 적용됨` : label}
    {...props}
  >
    <Image src="/images/category/filter.svg" alt="" width={20} height={20} className="size-5" />
    {count > 0 && (
      <span className="flex size-5 items-center justify-center rounded-full bg-primary-700 text-[0.6875rem] text-white">
        {count}
      </span>
    )}
  </Button>
)

export { FilterButton, type FilterButtonProps }
