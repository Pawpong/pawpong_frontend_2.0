'use client'

import { useMemo } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { noticeQueries } from '@/entities/notice'
import { ChevronDownIcon } from '@/shared/assets'
import { dedupeBy } from '@/shared/lib/dedupeBy'
import { flattenPages } from '@/shared/lib/infiniteList'
import { formatDate } from '@/shared/lib/formatDate'
import { Badge, InfiniteScrollTrigger, ListState, NavigationBar } from '@/shared/ui'
import { ListRowsSkeleton } from '@/shared/ui/Skeleton'
import type { Notice } from '@/shared/types'
import { PAGE_TITLE } from '@/shared/config'

// 공지 행 — FAQ 목록(FaqItem)과 완전히 같은 규격.
// 카드/보더/그림자 없이 neutral-300 구분선만 있는 플러시 리스트, 클릭하면(상세 이동 대신)
// 그 자리에서 펼쳐진다 — 목록 응답에 content가 이미 실려오므로 별도 상세 조회가 필요 없다.
const NoticeRow = ({ notice }: { notice: Notice }) => (
  <details className="group border-b border-neutral-300 last:border-b-0">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left focus-ring-inset [&::-webkit-details-marker]:hidden">
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        {notice.isPinned && (
          <Badge variant="primaryFilled" size="md">
            고정
          </Badge>
        )}
        <span className="min-w-0 text-base leading-[1.5] font-semibold text-neutral-850">
          {notice.title}
        </span>
        <span className="text-xs font-medium text-neutral-700">
          {formatDate(notice.publishedAt ?? notice.createdAt)}
        </span>
      </span>
      <ChevronDownIcon className="size-6 shrink-0 text-neutral-850 transition-transform group-open:rotate-180" />
    </summary>
    <div className="mb-4 rounded-lg bg-point-100 p-3 text-base leading-[1.5] font-medium whitespace-pre-line text-neutral-850">
      {notice.content}
    </div>
  </details>
)

/** 공지사항 목록 (Figma 전체 메뉴 3555:416834). GET /api/v2/notice */
const NoticesContent = () => {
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
  } = useInfiniteQuery(noticeQueries.list())
  const notices = useMemo(() => dedupeBy(flattenPages(data), (notice) => notice.noticeId), [data])

  return (
    <div>
      <NavigationBar title={PAGE_TITLE.notices} titleAs="h1" backHref="/" />

      <div>
        {/* FAQ 목록과 같은 1134px 열 (pc:max-w-[70.875rem]) */}
        <div className="mx-auto w-full pc:max-w-[70.875rem]">
          <ListState
            isPending={isPending}
            isError={isError}
            isEmpty={notices.length === 0}
            loadingText="공지사항을 불러오는 중이에요."
            loadingFallback={<ListRowsSkeleton label="공지사항을 불러오는 중이에요." />}
            errorText="공지사항을 불러오지 못했어요."
            emptyText="등록된 공지사항이 없어요."
            onRetry={() => void refetch()}
            isRetrying={isRetrying}
          >
            <div>
              {notices.map((notice) => (
                <NoticeRow key={notice.noticeId} notice={notice} />
              ))}
            </div>
          </ListState>

          <InfiniteScrollTrigger
            onIntersect={fetchNextPage}
            hasNextPage={!!hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            isError={isFetchNextPageError}
          />
        </div>
      </div>
    </div>
  )
}

export { NoticesContent }
