'use client'

import { useState } from 'react'
import { useQueries } from '@tanstack/react-query'
import { breedQueries } from '@/entities/breed'
import { ChevronDownIcon } from '@/shared/assets'
import { CATEGORY_TO_PET_TYPE } from '@/shared/lib/petCategory'
import type { AnimalCategory, BreedPetType } from '@/shared/types'
import { Button, Checkbox, FilterTab, Input, Sheet, SideNavTitle } from '@/shared/ui'
import { ALL_REGIONS, REGION_OPTIONS, WANTED_BREED_FILTER_LIMIT } from '../_lib/constants'
import type { ExploreRegion } from '../_lib/constants'
import type { ExploreQuery } from '../_lib/useExploreQuery'

// 분양 희망 탭의 품종·지역 고르기 — 폰은 [품종 ▾][지역 ▾] 칩 → 시트, PC 는 왼쪽 칸에 펼친 체크 목록

interface WantedFiltersProps {
  query: ExploreQuery
  onChange: (patch: Partial<ExploreQuery>) => void
}

interface BreedGroup {
  key: string
  label: string
  breeds: string[]
}

const BREED_PET_TYPES: BreedPetType[] = ['dog', 'cat']
const PET_LABEL: Record<BreedPetType, string> = { dog: '강아지', cat: '고양이' }
/** PC 왼쪽 칸에서 묶음마다 처음 보이는 수 — 나머지는 더보기 */
const SIDE_PREVIEW = 6

/** 고른 동물의 품종 묶음. 동물 '전체'면 강아지·고양이 묶음을 이어 붙이고, 도마뱀은 목록이 없어 빈 배열 */
const useBreedGroups = (category: AnimalCategory): BreedGroup[] => {
  const petType = CATEGORY_TO_PET_TYPE[category]
  const petTypes = BREED_PET_TYPES.filter((type) => !petType || type === petType)
  const lists = useQueries({ queries: petTypes.map((type) => breedQueries.list(type)) })
  return lists.flatMap(({ data }, i) =>
    (data?.categories ?? []).map((group) => ({
      key: `${petTypes[i]}-${group.category}`,
      label: petTypes.length > 1 ? `${PET_LABEL[petTypes[i]]} · ${group.category}` : group.category,
      breeds: group.breeds,
    })),
  )
}

const searchGroups = (groups: BreedGroup[], keyword: string) =>
  groups
    .map((group) => ({ ...group, breeds: group.breeds.filter((b) => b.includes(keyword.trim())) }))
    .filter((group) => group.breeds.length > 0)

const toggle = (list: string[], breed: string) =>
  list.includes(breed) ? list.filter((b) => b !== breed) : [...list, breed]

const isBreedDisabled = (list: string[], breed: string) =>
  list.length >= WANTED_BREED_FILTER_LIMIT && !list.includes(breed)

const BreedLimitNotice = () => (
  <p className="text-xs text-neutral-700">
    품종은 최대 {WANTED_BREED_FILTER_LIMIT}개까지 선택할 수 있어요.
  </p>
)

const NoBreed = () => (
  <p className="py-6 text-center text-body-sm text-neutral-700">찾는 품종이 없어요.</p>
)

const SheetFooter = ({
  onReset,
  applyLabel,
  onApply,
}: {
  onReset: () => void
  applyLabel: string
  onApply: () => void
}) => (
  <div className="flex gap-2">
    <Button intent="secondary" size="md" width="full" onClick={onReset}>
      초기화
    </Button>
    <Button size="md" width="full" onClick={onApply}>
      {applyLabel}
    </Button>
  </div>
)

/** 모바일 — 동물 칩 아래 [품종 ▾][지역 ▾]. 시트 안에서 고른 값은 '적용'해야 목록에 걸린다 */
export const WantedFilterChips = ({ query, onChange }: WantedFiltersProps) => {
  const groups = useBreedGroups(query.category)
  const [open, setOpen] = useState<'breed' | 'region' | null>(null)
  const [breeds, setBreeds] = useState<string[]>([])
  const [keyword, setKeyword] = useState('')
  const [region, setRegion] = useState<ExploreRegion>(ALL_REGIONS)
  const close = () => setOpen(null)
  const shown = searchGroups(groups, keyword)
  const regionLabel = REGION_OPTIONS.find((option) => option.value === query.region)?.label

  return (
    <div className="lap:hidden">
      <div
        role="group"
        aria-label="품종·지역"
        className="-mx-1 -my-1 flex min-w-0 gap-1.5 overflow-x-auto px-1 py-1"
      >
        {/* 도마뱀은 품종 목록이 없다 */}
        {query.category !== 'lizard' && (
          <FilterTab
            selected={query.breeds.length > 0}
            aria-haspopup="dialog"
            onClick={() => {
              setBreeds(query.breeds)
              setKeyword('')
              setOpen('breed')
            }}
          >
            {query.breeds.length > 0 ? `품종 ${query.breeds.length}` : '품종'}
            <ChevronDownIcon className="size-3" />
          </FilterTab>
        )}
        <FilterTab
          selected={query.region !== ALL_REGIONS}
          aria-haspopup="dialog"
          onClick={() => {
            setRegion(query.region)
            setOpen('region')
          }}
        >
          {query.region === ALL_REGIONS ? '지역' : regionLabel}
          <ChevronDownIcon className="size-3" />
        </FilterTab>
      </div>

      <Sheet
        open={open === 'breed'}
        onOpenChange={(next) => !next && close()}
        title="품종"
        footer={
          <SheetFooter
            onReset={() => setBreeds([])}
            applyLabel={breeds.length > 0 ? `${breeds.length}개 적용` : '전체 품종으로 보기'}
            onApply={() => {
              onChange({ breeds })
              close()
            }}
          />
        }
      >
        <div className="flex flex-col gap-4">
          <Input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="품종 이름 검색"
            aria-label="품종 이름 검색"
          />
          <BreedLimitNotice />
          {shown.map((group) => (
            <div
              key={group.key}
              role="group"
              aria-label={group.label}
              className="flex flex-col gap-2"
            >
              <p className="text-xs font-semibold text-neutral-700">{group.label}</p>
              <div className="flex flex-wrap gap-1.5">
                {group.breeds.map((breed) => (
                  <FilterTab
                    key={breed}
                    selected={breeds.includes(breed)}
                    disabled={isBreedDisabled(breeds, breed)}
                    onClick={() => setBreeds(toggle(breeds, breed))}
                  >
                    {breed}
                  </FilterTab>
                ))}
              </div>
            </div>
          ))}
          {groups.length > 0 && shown.length === 0 && <NoBreed />}
        </div>
      </Sheet>

      <Sheet
        open={open === 'region'}
        onOpenChange={(next) => !next && close()}
        title="지역"
        footer={
          <SheetFooter
            onReset={() => setRegion(ALL_REGIONS)}
            applyLabel="적용"
            onApply={() => {
              onChange({ region })
              close()
            }}
          />
        }
      >
        <div role="group" aria-label="지역" className="flex flex-wrap gap-1.5">
          {REGION_OPTIONS.map((option) => (
            <FilterTab
              key={option.value}
              selected={region === option.value}
              onClick={() => setRegion(option.value)}
            >
              {option.label}
            </FilterTab>
          ))}
        </div>
      </Sheet>
    </div>
  )
}

/** PC 왼쪽 칸 — 검색 + 묶음별 체크 목록(묶음마다 6개 + 더보기). 누르는 즉시 목록에 걸린다 */
export const WantedBreedSideFilter = ({ query, onChange }: WantedFiltersProps) => {
  const groups = useBreedGroups(query.category)
  const [keyword, setKeyword] = useState('')
  const [expanded, setExpanded] = useState<string[]>([])
  if (groups.length === 0) return null
  const shown = searchGroups(groups, keyword)

  return (
    <div>
      <SideNavTitle>품종</SideNavTitle>
      <div className="flex flex-col gap-3 px-4">
        <Input
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="품종 검색"
          aria-label="품종 검색"
        />
        <BreedLimitNotice />
        {shown.map((group) => {
          const all = expanded.includes(group.key) || keyword.trim() !== ''
          return (
            <div key={group.key} role="group" aria-label={group.label}>
              <p className="text-xs text-neutral-700">{group.label}</p>
              {(all ? group.breeds : group.breeds.slice(0, SIDE_PREVIEW)).map((breed) => (
                <label
                  key={breed}
                  className="flex min-h-9 cursor-pointer items-center gap-2 text-body-sm text-neutral-850"
                >
                  <Checkbox
                    size="medium"
                    checked={query.breeds.includes(breed)}
                    disabled={isBreedDisabled(query.breeds, breed)}
                    onCheckedChange={() => onChange({ breeds: toggle(query.breeds, breed) })}
                  />
                  {breed}
                </label>
              ))}
              {!all && group.breeds.length > SIDE_PREVIEW && (
                <button
                  type="button"
                  onClick={() => setExpanded([...expanded, group.key])}
                  className="min-h-9 text-xs text-neutral-700 underline focus-ring"
                >
                  {group.breeds.length - SIDE_PREVIEW}개 더보기
                </button>
              )}
            </div>
          )
        })}
        {shown.length === 0 && <NoBreed />}
      </div>
    </div>
  )
}
