'use client'

import { useQuery } from '@tanstack/react-query'
import { wantedPostQueries } from '@/entities/wanted-post'
import { WantedPostForm } from '@/features/wanted-post'
import { AsyncState, NavigationBar } from '@/shared/ui'

export const WantedPostEdit = ({ wantedPostId }: { wantedPostId: string }) => {
  const { data, isError, isFetching, refetch } = useQuery({
    ...wantedPostQueries.detail(wantedPostId),
    throwOnError: false,
  })

  if (data?.isMine) return <WantedPostForm post={data} />

  return (
    <>
      <NavigationBar title="분양 희망 글 수정" backHref={`/wanted/${wantedPostId}`} />
      {data ? (
        <AsyncState status="empty" message="내가 쓴 글만 수정할 수 있어요." />
      ) : (
        <AsyncState
          status={isError ? 'error' : 'loading'}
          message={
            isError ? '분양 희망 글을 불러오지 못했어요.' : '분양 희망 글을 불러오는 중이에요.'
          }
          onRetry={isError ? () => void refetch() : undefined}
          isRetrying={isFetching}
        />
      )}
    </>
  )
}
