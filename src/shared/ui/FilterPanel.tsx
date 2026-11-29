import type { ReactNode } from 'react'
import { Button } from './Button'
import { FilterTab } from './FilterTab'

interface FilterPanelProps {
  /** 필터 버튼의 aria-controls 가 가리킬 id */
  id: string
  children: ReactNode
  onReset: () => void
  /** 주요 버튼 문구 — 걸린 결과 수 등 */
  applyLabel: string
  onApply: () => void
}

/**
 * 목록 위 펼침 필터 칸 — 탐색·커뮤니티 공통. 필터 버튼(FilterButton)으로 열어 그 바로 아래에 둔다.
 * 바텀시트와 달리 앱 탭 바에 가려지지 않는다. 아래 줄은 초기화 + 주요 동작(노랑) 버튼.
 */
const FilterPanel = ({ id, children, onReset, applyLabel, onApply }: FilterPanelProps) => (
  <div id={id} className="flex flex-col gap-4 rounded-xl bg-neutral-50 p-4">
    {children}
    <div className="flex gap-2">
      <Button intent="secondary" size="md" width="fill" onClick={onReset}>
        초기화
      </Button>
      <div className="flex flex-[2]">
        <Button intent="primary" size="md" width="fill" onClick={onApply}>
          {applyLabel}
        </Button>
      </div>
    </div>
  </div>
)

interface FilterChipRowProps<Value extends string> {
  label: string
  options: ReadonlyArray<{ value: Value; label: string }>
  /** 고른 값 — 아무것도 안 골랐으면 undefined */
  value: Value | undefined
  onSelect: (value: Value) => void
}

interface FilterRowProps {
  label: string
  /** 입력칸 한 개를 담는 줄이면 그 id — 이름이 <label> 로 이어진다 */
  htmlFor?: string
  children: ReactNode
}

const ROW_LABEL = 'w-16 shrink-0 text-body-sm font-semibold text-neutral-700'

// [refactored] 펼침 필터 칸의 한 줄 — 왼쪽 이름 칸을 칩 줄·입력 줄이 같이 쓴다.
// 이름은 오른쪽 첫 줄 글자와 밑선(baseline)을 맞춰, 칩(30px)·입력칸(40px) 높이마다 위 여백을 따로 주지 않는다
const FilterRow = ({ label, htmlFor, children }: FilterRowProps) => (
  <div className="flex items-baseline gap-3">
    {htmlFor ? (
      <label htmlFor={htmlFor} className={ROW_LABEL}>
        {label}
      </label>
    ) : (
      <span className={ROW_LABEL}>{label}</span>
    )}
    <div className="min-w-0 flex-1">{children}</div>
  </div>
)

/** 펼침 필터 칸의 칩 줄 — 왼쪽 이름, 오른쪽 칩(FilterTab) */
const FilterChipRow = <Value extends string>({
  label,
  options,
  value,
  onSelect,
}: FilterChipRowProps<Value>) => (
  // [refactored] 이름 칸은 FilterRow 가 맡는다
  <FilterRow label={label}>
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <FilterTab
          key={option.value}
          selected={value === option.value}
          onClick={() => onSelect(option.value)}
        >
          {option.label}
        </FilterTab>
      ))}
    </div>
  </FilterRow>
)

export {
  FilterPanel,
  FilterRow,
  FilterChipRow,
  type FilterPanelProps,
  type FilterRowProps,
  type FilterChipRowProps,
}
