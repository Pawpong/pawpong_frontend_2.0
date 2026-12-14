'use client'

import Image from 'next/image'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { ANIMAL_CATEGORIES, CATEGORY_LABEL } from '@/shared/types'
import type { AnimalCategory } from '@/shared/types'
import { FilterChipRow, FilterPanel, FilterTab, SideNav, SideNavTitle, Switch } from '@/shared/ui'
import {
  ADOPTION_STATUS_OPTIONS,
  ALL_REGIONS,
  CATEGORY_ICON,
  EXPLORE_COUNT_UNIT,
  REGION_OPTIONS,
  SORT_OPTIONS,
} from '../_lib/constants'
import { useExploreTotal } from '../_lib/exploreQueries'
import type { ExploreQuery } from '../_lib/useExploreQuery'
import { WantedBreedSideFilter } from './WantedFilters'

interface ExploreFiltersProps {
  query: ExploreQuery
  onChange: (patch: Partial<ExploreQuery>) => void
}

const CategoryIcon = ({ category, className }: { category: AnimalCategory; className: string }) => (
  <Image
    src={CATEGORY_ICON[category]}
    alt=""
    width={32}
    height={32}
    loading="eager"
    className={cn('shrink-0 object-contain', className)}
  />
)

// 브리더 탐색은 '분양중' 하나만 거를 수 있어 스위치로, 입양 탐색은 상태가 셋이라 고르기로 둔다
const AvailableSwitch = ({ query, onChange }: ExploreFiltersProps) => (
  <label className="flex min-h-10 cursor-pointer items-center justify-between gap-3 text-body-md font-medium text-neutral-700">
    분양중인 브리더만 보기
    <Switch
      checked={query.status === 'available'}
      onCheckedChange={(checked) => onChange({ status: checked ? 'available' : 'all' })}
    />
  </label>
)

/** PC 왼쪽 필터 — 커뮤니티 사이드바와 같은 목록(SideNav)으로 동물 종류·분양 상태·지역을 고른다 */
export const ExploreSideFilters = ({
  query,
  onChange,
  header,
}: ExploreFiltersProps & { header?: ReactNode }) => {
  const isBreeder = query.type === 'breeder'
  return (
    // 스크롤해도 상단바(--header-h) + 고정 탭 바(PC 약 3.9rem — TabBar·Tabs.tsx underline) 아래에 머문다.
    // 탭 바 높이가 바뀌면 이 값도 같이 바꾼다.
    // 분양 희망의 품종 목록처럼 화면보다 길어지면 칸 안에서 스크롤한다 (아래 1rem 남김)
    <aside
      aria-label="탐색 조건"
      className="sticky top-[calc(var(--header-h)+4rem)] hidden max-h-[calc(100dvh-var(--header-h)-5rem)] flex-col gap-6 overflow-y-auto overscroll-contain lap:flex"
    >
      {header}
      <SideNav
        label="동물 종류"
        title="동물 종류"
        items={ANIMAL_CATEGORIES.map((category) => ({
          key: category,
          label: CATEGORY_LABEL[category],
          icon: <CategoryIcon category={category} className="size-7" />,
          selected: query.category === category,
          onSelect: () => onChange({ category }),
        }))}
      />
      {isBreeder && (
        <div>
          <SideNavTitle>분양 상태</SideNavTitle>
          <div className="px-4">
            <AvailableSwitch query={query} onChange={onChange} />
          </div>
        </div>
      )}
      {query.type === 'adoption' && (
        <SideNav
          label="분양 상태"
          title="분양 상태"
          items={ADOPTION_STATUS_OPTIONS.map((option) => ({
            key: option.value,
            label: option.label,
            selected: query.status === option.value,
            onSelect: () => onChange({ status: option.value }),
          }))}
        />
      )}
      {/* 입양 목록 API 에는 지역 조건이 없다 */}
      {query.type !== 'adoption' && (
        <SideNav
          label="지역"
          title="지역"
          items={REGION_OPTIONS.map((option) => ({
            key: option.value,
            label: option.label,
            selected: query.region === option.value,
            onSelect: () => onChange({ region: option.value }),
          }))}
        />
      )}
      {query.type === 'wanted' && <WantedBreedSideFilter query={query} onChange={onChange} />}
    </aside>
  )
}

/**
 * 모바일 동물 종류 칩 — 검색창 아래 늘 보이는 1차 분류.
 * 검색창과의 간격은 탭 바 → 검색창 간격(16px, data-gap="snug")과 같게 — 부모 줄 간격 12px + mt-1
 */
export const ExploreCategoryChips = ({ query, onChange }: ExploreFiltersProps) => (
  <div className="mt-1 lap:hidden">
    {/* 포커스 테두리가 잘리지 않게 둔 위아래 여백(py-1)은 바깥 간격에 셈하지 않는다(-my-1) */}
    <div
      role="group"
      aria-label="동물 종류"
      className="-mx-1 -my-1 flex min-w-0 gap-1.5 overflow-x-auto px-1 py-1"
    >
      {ANIMAL_CATEGORIES.map((category) => (
        <FilterTab
          key={category}
          selected={query.category === category}
          aria-pressed={query.category === category}
          onClick={() => onChange({ category })}
        >
          <CategoryIcon category={category} className="size-5" />
          {CATEGORY_LABEL[category]}
        </FilterTab>
      ))}
    </div>
  </div>
)

interface ExploreFilterPanelProps extends ExploreFiltersProps {
  panelId: string
  onClose: () => void
}

/**
 * 모바일 필터 펼침 칸 — '총 N명' 줄의 필터 버튼으로 열어 그 아래에 정렬·지역·분양 상태를 고른다.
 * 분양 희망은 정렬·분양 상태가 없어 지역만 있다 (품종은 위 칩 → 시트, WantedFilterChips).
 * 고르는 즉시 목록에 걸리고(URL), 아래 버튼은 걸린 개수를 보여 주며 칸을 닫는다.
 */
export const ExploreFilterPanel = ({
  query,
  onChange,
  panelId,
  onClose,
}: ExploreFilterPanelProps) => {
  const total = useExploreTotal(query) ?? 0
  const isBreeder = query.type === 'breeder'

  return (
    <FilterPanel
      id={panelId}
      onReset={() => onChange({ sort: 'popular', status: 'all', region: ALL_REGIONS })}
      applyLabel={`${total.toLocaleString()}${EXPLORE_COUNT_UNIT[query.type]} 보기`}
      onApply={onClose}
    >
      {query.type !== 'wanted' && (
        <FilterChipRow
          label="정렬"
          options={SORT_OPTIONS}
          value={query.sort}
          onSelect={(sort) => onChange({ sort })}
        />
      )}
      {/* 입양 목록 API 에는 지역 조건이 없다 */}
      {query.type !== 'adoption' && (
        <FilterChipRow
          label="지역"
          options={REGION_OPTIONS}
          value={query.region}
          onSelect={(region) => onChange({ region })}
        />
      )}
      {isBreeder && <AvailableSwitch query={query} onChange={onChange} />}
      {query.type === 'adoption' && (
        <FilterChipRow
          label="분양 상태"
          options={ADOPTION_STATUS_OPTIONS}
          value={query.status}
          onSelect={(status) => onChange({ status })}
        />
      )}
    </FilterPanel>
  )
}
