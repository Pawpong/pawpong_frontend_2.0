'use client'

import { useId, useMemo, useState } from 'react'
import Link from 'next/link'
import { useInfiniteQuery } from '@tanstack/react-query'
import { PlusIcon } from '@/shared/assets'
import {
  Button,
  buttonVariants,
  Dropdown,
  FilterButton,
  InfiniteScrollTrigger,
  ListState,
  ListingCardGridSkeleton,
  SearchBar,
  TabBarList,
  Tabs,
  TabsContent,
} from '@/shared/ui'
import { TEXT, PAGE_TITLE } from '@/shared/config'
import { mapAdoptionCard } from '@/shared/lib/mapAdoptionCard'
import { dedupeBy } from '@/shared/lib/dedupeBy'
import { useGnbHeight } from '@/shared/lib/useGnbHeight'
import { useAuthStatus } from '@/shared/lib/useAuthStatus'
import { AdoptionCardGrid } from '@/features/adoption'
import type { AdoptionSortType } from '@/shared/types'
import { BreederExploreContent } from './BreederExploreContent'
import { WantedExploreContent } from './WantedExploreContent'
import { WantedFilterChips } from './WantedFilters'
import { ExploreCategoryChips, ExploreFilterPanel, ExploreSideFilters } from './ExploreFilters'
import {
  EXPLORE_COUNT_UNIT,
  EXPLORE_GRID,
  EXPLORE_SECTION_CONTAINER,
  EXPLORE_TABS,
  SORT_OPTIONS,
} from '../_lib/constants'
import type { ExploreType } from '../_lib/constants'
import { adoptionExploreQuery, useExploreTotal } from '../_lib/exploreQueries'
import {
  countExploreFilters,
  DEFAULT_QUERY,
  hasNarrowedQuery,
  useExploreQuery,
} from '../_lib/useExploreQuery'
import { flattenPages } from '@/shared/lib/infiniteList'

const SEARCH_PLACEHOLDER = {
  breeder: {
    mobile: '브리더·품종·지역 검색',
    desktop: '브리더 이름, 품종, 지역으로 검색해 보세요',
  },
  adoption: { mobile: '검색해서 원하는 동물 찾기', desktop: '검색해서 원하는 동물 찾기' },
  wanted: { mobile: '분양 희망 글 검색', desktop: '동물·품종·소개글로 검색해 보세요' },
} as const

// 탐색 — 탭 · 검색 · 필터(PC 왼쪽 칸 / 모바일 칩 + 펼침) · 목록.
// 헤더와 탭만 붙어 있고 검색·필터는 스크롤로 지나가 카드가 먼저 보이게 한다.
const ExploreContent = () => {
  const { query, setQuery } = useExploreQuery()
  const { userRole } = useAuthStatus()
  const selectedType = query.type
  const isWanted = selectedType === 'wanted'
  const canWriteWantedPost = isWanted && userRole !== 'breeder'
  const gnbHeight = useGnbHeight()
  const narrowed = hasNarrowedQuery(query)
  const total = useExploreTotal(query)
  // 모바일 필터 펼침 — 버튼은 '총 N명' 줄 오른쪽, 펼침 칸은 그 바로 아래(ExploreFilterPanel)
  const filterPanelId = useId()
  const [filterOpen, setFilterOpen] = useState(false)

  // 입양 탐색 실데이터 — 카테고리는 petType, 필터는 sort/status 로 v2 API 조회 (서버 필터링)
  const listQuery = useInfiniteQuery({
    ...adoptionExploreQuery(query),
    enabled: query.type === 'adoption',
  })
  const { data: listData, isPending, isError, refetch, isFetching: isRetrying } = listQuery

  // 무한스크롤 페이지 병합 시 listingId 중복 제거 — 서버 페이지네이션이 경계에서 항목을
  // 겹쳐 주더라도 React key 중복(카드 중복/누락)이 발생하지 않도록 방어한다.
  const listings = useMemo(
    () => dedupeBy(flattenPages(listData).map(mapAdoptionCard), (listing) => listing.listingId),
    [listData],
  )

  // 탭을 바꾸면 조건을 처음으로 — 분양 상태·지역은 탭마다 고를 수 있는 값이 다르다
  const handleTypeChange = (type: ExploreType) => setQuery({ ...DEFAULT_QUERY, type })

  // 필터로 비었을 때만 되돌아갈 길을 준다. 초기화는 뒤로가기 한 번에 목록으로 돌아오게 히스토리를 쌓지 않는다
  const emptyAction = narrowed ? (
    <Button
      intent="secondary"
      size="md"
      onClick={() =>
        setQuery({ ...DEFAULT_QUERY, type: query.type, sort: query.sort }, { replace: true })
      }
    >
      필터 초기화
    </Button>
  ) : undefined

  return (
    // 탭이 가리키는 목록 패널이 같은 Tabs 안에 있어야 하므로 Tabs 루트가 sticky 머리와 목록을 함께 감싼다.
    <Tabs
      value={selectedType}
      onValueChange={(value) => handleTypeChange(value as ExploreType)}
      className="w-full"
    >
      {/* 화면 대표 제목(h1) — 보이는 제목 없이 탭이 바로 시작해 보이지 않는 제목으로 둔다 */}
      <h1 className="sr-only">{PAGE_TITLE.explore}</h1>
      <TabBarList
        items={EXPLORE_TABS}
        ariaLabel="탐색 유형"
        barClassName="sticky z-sticky"
        barStyle={{ top: gnbHeight }}
      />

      <TabsContent value={selectedType}>
        <div className="grid min-w-0 grid-cols-1 lap:grid-cols-[13rem_minmax(0,1fr)] lap:items-start lap:gap-12">
          <ExploreSideFilters
            query={query}
            onChange={setQuery}
            footer={
              canWriteWantedPost && (
                <div className="border-t border-neutral-100 pt-6">
                  <Link
                    href="/wanted/write"
                    aria-label="분양 희망 글 쓰기"
                    className={buttonVariants({ intent: 'primary', size: 'lg', width: 'full' })}
                  >
                    글 쓰기
                  </Link>
                </div>
              )
            }
          />

          <div className="flex min-w-0 flex-col gap-3">
            {/* 탭을 바꾸거나 초기화로 검색어가 비면 입력칸도 비운다 */}
            <SearchBar
              size="lg"
              key={`${query.type}-${query.keyword}`}
              defaultValue={query.keyword}
              placeholder={SEARCH_PLACEHOLDER[query.type]}
              onSubmit={(keyword) => setQuery({ keyword })}
            />
            <ExploreCategoryChips query={query} onChange={setQuery} />
            {isWanted && <WantedFilterChips query={query} onChange={setQuery} />}

            {/* 목록 머리 — 개수 · (PC) 정렬 · (모바일) 필터. 목록 밖에 둬서 0건이어도 필터를 풀 수 있다.
                줄 높이는 32px. 개수·정렬·필터를 모두 아래쪽(카드 쪽)에 붙이고, 버튼은 아래로 넘쳐 가운데가 글자 가운데와 맞는다 */}
            <div
              className={`flex min-h-8 justify-between gap-3 ${
                isWanted ? 'items-center' : 'items-end'
              }`}
            >
              <p className={TEXT.meta}>
                {total !== undefined &&
                  `총 ${total.toLocaleString()}${EXPLORE_COUNT_UNIT[query.type]}`}
              </p>
              {canWriteWantedPost && (
                <div className="lap:hidden">
                  <Link
                    href="/wanted/write"
                    aria-label="분양 희망 글 쓰기"
                    className={buttonVariants({ intent: 'link', size: 'sm' })}
                  >
                    <PlusIcon aria-hidden className="size-4" />글 쓰기
                  </Link>
                </div>
              )}
              {/* 분양 희망은 최신순 하나뿐이라 정렬이 없다 */}
              {!isWanted && (
                <div className="-mb-1.5 hidden lap:block">
                  <Dropdown
                    appearance="bare"
                    ariaLabel="정렬"
                    options={[...SORT_OPTIONS]}
                    value={query.sort}
                    onValueChange={(sort) => setQuery({ sort: sort as AdoptionSortType })}
                  />
                </div>
              )}
              {/* 모바일 정렬은 필터 펼침 칸에 있다. 둘레 여백만큼 바깥으로 빼 아이콘 끝을 본문 끝에 맞춘다.
                  분양 희망은 품종·지역 칩이 위에 있어 필터 버튼이 없다 */}
              {!isWanted && (
                <div className="-mr-2 -mb-2.5 lap:hidden">
                  <FilterButton
                    label="필터"
                    count={countExploreFilters(query)}
                    aria-expanded={filterOpen}
                    aria-controls={filterPanelId}
                    onClick={() => setFilterOpen((open) => !open)}
                  />
                </div>
              )}
            </div>
            {/* PC 는 왼쪽 필터가 같은 조건을 맡는다 */}
            {filterOpen && !isWanted && (
              <div className="lap:hidden">
                <ExploreFilterPanel
                  query={query}
                  onChange={setQuery}
                  panelId={filterPanelId}
                  onClose={() => setFilterOpen(false)}
                />
              </div>
            )}

            {isWanted ? (
              <WantedExploreContent
                query={query}
                emptyText={
                  narrowed ? '조건에 맞는 분양 희망 글이 없어요.' : '등록된 분양 희망 글이 없어요.'
                }
                emptyAction={emptyAction}
              />
            ) : query.type === 'breeder' ? (
              <BreederExploreContent
                query={query}
                emptyText={narrowed ? '조건에 맞는 브리더가 없어요.' : '등록된 브리더가 없어요.'}
                emptyAction={emptyAction}
              />
            ) : (
              <div className={EXPLORE_SECTION_CONTAINER}>
                <section className="flex flex-col gap-3">
                  <ListState
                    appPublicContent
                    isPending={isPending}
                    isError={isError}
                    isEmpty={listings.length === 0}
                    loadingText="분양글을 불러오는 중이에요."
                    loadingFallback={
                      <ListingCardGridSkeleton
                        label="분양글을 불러오는 중이에요."
                        className={EXPLORE_GRID}
                      />
                    }
                    errorText="분양글을 불러오지 못했어요."
                    emptyText={
                      narrowed ? '조건에 맞는 분양글이 없어요.' : '등록된 분양글이 없어요.'
                    }
                    emptyAction={emptyAction}
                    onRetry={() => void refetch()}
                    isRetrying={isRetrying}
                  >
                    <AdoptionCardGrid listings={listings} className={EXPLORE_GRID} />
                  </ListState>
                </section>
                <InfiniteScrollTrigger query={listQuery} />
              </div>
            )}
          </div>
        </div>
      </TabsContent>
    </Tabs>
  )
}

export { ExploreContent }
