'use client'

import { useMemo, type ReactNode } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { WantedPostList } from '@/entities/wanted-post'
import { dedupeBy } from '@/shared/lib/dedupeBy'
import { flattenPages } from '@/shared/lib/infiniteList'
import { InfiniteScrollTrigger, ListState } from '@/shared/ui'
import { EXPLORE_SECTION_CONTAINER } from '../_lib/constants'
import { wantedExploreQuery } from '../_lib/exploreQueries'
import type { ExploreQuery } from '../_lib/useExploreQuery'

interface WantedExploreContentProps {
  query: ExploreQuery
  emptyText: ReactNode
  emptyAction?: ReactNode
}

// 탐색의 분양 희망 탭 — 검색·필터는 ExploreContent 가 그린다
const WantedExploreContent = ({ query, emptyText, emptyAction }: WantedExploreContentProps) => {
  const list = useInfiniteQuery(wantedExploreQuery(query))
  const { data, isPending, isError } = list
  const posts = useMemo(() => dedupeBy(flattenPages(data), (post) => post.id), [data])

  return (
    <div className={EXPLORE_SECTION_CONTAINER}>
      <section className="flex flex-col gap-3">
        <ListState
          appPublicContent
          isPending={isPending}
          isError={isError}
          isEmpty={posts.length === 0}
          loadingText="분양 희망 글을 불러오는 중이에요."
          errorText="분양 희망 글을 불러오지 못했어요."
          emptyText={emptyText}
          emptyAction={emptyAction}
        >
          <WantedPostList posts={posts} />
        </ListState>
      </section>
      <InfiniteScrollTrigger query={list} />
    </div>
  )
}

export { WantedExploreContent }
