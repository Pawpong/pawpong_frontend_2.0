'use client'

import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import {
  InfiniteScrollTrigger,
  ListState,
  ListingCardGrid,
  ListingCardGridSkeleton,
} from '@/shared/ui'
import { dedupeBy } from '@/shared/lib/dedupeBy'
import { flattenPages } from '@/shared/lib/infiniteList'
import { BreederListCard } from '@/app/(main)/home/_ui/BreederCard'
import { EXPLORE_GRID, EXPLORE_SECTION_CONTAINER } from '../_lib/constants'
import { breederExploreQuery } from '../_lib/exploreQueries'
import type { ExploreQuery } from '../_lib/useExploreQuery'

interface BreederExploreContentProps {
  /** URL 의 탐색 조건 — 카테고리·검색어·필터를 입양 탭과 같은 방식으로 받는다 */
  query: ExploreQuery
  emptyText: ReactNode
  emptyAction?: ReactNode
}

// 상단 카테고리·필터는 ExploreContent 에서 공통 렌더.
// 목록 레이아웃은 입양 탐색과 동일 — 공용 그리드 / 무한스크롤.
const BreederExploreContent = ({ query, emptyText, emptyAction }: BreederExploreContentProps) => {
  const listQuery = useInfiniteQuery(breederExploreQuery(query))
  const { data, isPending, isError, refetch, isFetching: isRetrying } = listQuery

  // 서버 페이지 경계에서 항목이 겹쳐도 React key가 중복되지 않도록 방어 (입양 탭과 동일)
  const breeders = useMemo(
    () => dedupeBy(flattenPages(data), (breeder) => breeder.breederId),
    [data],
  )

  return (
    <div className={EXPLORE_SECTION_CONTAINER}>
      <section className="flex flex-col gap-3">
        <ListState
          appPublicContent
          isPending={isPending}
          isError={isError}
          isEmpty={breeders.length === 0}
          loadingText="브리더를 불러오는 중이에요."
          loadingFallback={
            <ListingCardGridSkeleton label="브리더를 불러오는 중이에요." className={EXPLORE_GRID} />
          }
          errorText="브리더를 불러오지 못했어요."
          emptyText={emptyText}
          emptyAction={emptyAction}
          onRetry={() => void refetch()}
          isRetrying={isRetrying}
        >
          <ListingCardGrid
            className={EXPLORE_GRID}
            items={breeders}
            getKey={(breeder) => breeder.breederId}
            renderItem={(breeder, index) => (
              <BreederListCard breeder={breeder} preload={index < 4} />
            )}
          />
        </ListState>
      </section>
      <InfiniteScrollTrigger query={listQuery} />
    </div>
  )
}

export { BreederExploreContent }
