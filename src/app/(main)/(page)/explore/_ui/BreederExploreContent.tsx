'use client'

import { toActivityLevel } from '@/entities/gamification'
import { memo, useMemo } from 'react'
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
import { BreederCard } from '@/app/(main)/home/_ui/BreederCard'
import { EXPLORE_GRID, EXPLORE_SECTION_CONTAINER } from '../_lib/constants'
import { breederExploreQuery } from '../_lib/exploreQueries'
import type { ExploreQuery } from '../_lib/useExploreQuery'
import type { Breeder, FavoriteBreeder } from '@/shared/types'

// Breeder(API) → BreederCard 뷰 모델. 카드는 즐겨찾는 브리더 탭과 같은 것을 쓴다.
const toBreederCardModel = (breeder: Breeder): FavoriteBreeder => ({
  id: breeder.breederId,
  nickname: breeder.breederName,
  imageUrl: breeder.profileImage ?? breeder.representativePhotos[0] ?? null,
  badges: [],
  isBreeding: breeder.isAdoptionAvailable,
  location: breeder.location,
  date: breeder.createdAt,
  isFavorited: breeder.isFavorited,
})

/**
 * 탐색 카드 한 장 — 쿼리 캐시의 원본을 받아 안에서 카드 모델·레벨을 만든다.
 * 새 페이지가 붙어도 기존 원본은 같은 객체라 memo 가 기존 카드를 건너뛴다.
 */
const ExploreBreederItem = memo(function ExploreBreederItem({
  breeder,
  preload,
}: {
  breeder: Breeder
  preload: boolean
}) {
  const card = toBreederCardModel(breeder)
  return (
    // 공개 레벨은 탐색 응답 카드에 함께 온다 (레벨 공개가 꺼져 있으면 null) — 따로 요청하지 않는다
    <BreederCard
      level={toActivityLevel(breeder.level)}
      breeder={card}
      preload={preload && Boolean(card.imageUrl)}
    />
  )
})

interface BreederExploreContentProps {
  /** URL 의 탐색 조건 — 카테고리·검색어·필터를 입양 탭과 같은 방식으로 받는다 */
  query: ExploreQuery
  emptyText: ReactNode
  emptyAction?: ReactNode
}

// 상단 카테고리·필터는 ExploreContent 에서 공통 렌더.
// 목록 레이아웃은 입양 탐색과 동일 — 공용 그리드 / 무한스크롤.
const BreederExploreContent = ({ query, emptyText, emptyAction }: BreederExploreContentProps) => {
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    isPending,
    isError,
    refetch,
    isFetching: isRetrying,
  } = useInfiniteQuery(breederExploreQuery(query))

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
              <ExploreBreederItem breeder={breeder} preload={index < 4} />
            )}
          />
        </ListState>
      </section>
      <InfiniteScrollTrigger
        onIntersect={fetchNextPage}
        hasNextPage={hasNextPage ?? false}
        isFetchingNextPage={isFetchingNextPage}
        isError={isFetchNextPageError}
      />
    </div>
  )
}

export { BreederExploreContent }
