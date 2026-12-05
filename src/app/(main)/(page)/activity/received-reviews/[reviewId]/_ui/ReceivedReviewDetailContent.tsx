'use client'

import { useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { breederQueries } from '@/entities/breeder'
import { isApiError } from '@/shared/api'
import { flattenPages } from '@/shared/lib/infiniteList'
import type { BreederMyReviewItem, PaginationResponse } from '@/shared/types'
import { EmptyState } from '@/shared/ui'
import { ActivityDetailLayout } from '../../../_ui/ActivityDetailLayout'
import { ReceivedReviewRow } from '../../../_ui/ReceivedReviewRow'

type ReviewPages = InfiniteData<PaginationResponse<BreederMyReviewItem>>

export const ReceivedReviewDetailContent = ({ reviewId }: { reviewId: string }) => {
  const client = useQueryClient()
  // 목록에서 눌러 들어오면 이미 받은 항목을 그대로 쓴다(요청 없음). 알림·링크로 바로 들어오면 후기 하나만 받는다
  const listed = client
    .getQueriesData<ReviewPages>({ queryKey: breederQueries.myReviewsAll() })
    .flatMap(([queryKey, pages]) => {
      const item = flattenPages(pages).find((review) => review.reviewId === reviewId)
      return item ? [{ item, updatedAt: client.getQueryState(queryKey)?.dataUpdatedAt }] : []
    })
    .at(0)
  const {
    data: review,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    ...breederQueries.myReview(reviewId),
    initialData: listed?.item,
    initialDataUpdatedAt: listed?.updatedAt,
  })
  // 남의 후기·없는 후기는 서버가 404 — 다시 시도해도 같다
  const notFound = isApiError(error) && error.status === 404

  return (
    <ActivityDetailLayout
      title="받은 후기"
      backHref="/activity?tab=reviews"
      isPending={isPending}
      isError={isError && !notFound}
      hasData={!!review}
      onRetry={() => void refetch()}
      isRetrying={isFetching}
    >
      {review ? (
        <ReceivedReviewRow review={review} detail />
      ) : (
        notFound && <EmptyState message="후기를 찾을 수 없어요." />
      )}
    </ActivityDetailLayout>
  )
}
