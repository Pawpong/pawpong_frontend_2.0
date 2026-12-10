'use client'

import Link from 'next/link'
import { useInfiniteQuery } from '@tanstack/react-query'
import { WantedPostList, wantedPostQueries } from '@/entities/wanted-post'
import { flattenPages, getTotalItems } from '@/shared/lib/infiniteList'
import {
  buttonVariants,
  InfiniteScrollTrigger,
  ListHeader,
  ListState,
  NavigationBar,
} from '@/shared/ui'

export const MyWantedPosts = () => {
  const posts = useInfiniteQuery({ ...wantedPostQueries.mine(), throwOnError: false })
  const items = flattenPages(posts.data)

  return (
    <div className="flex flex-col gap-3">
      <NavigationBar title="내 분양 희망 글" backHref="/home?tab=manage" />
      <ListHeader
        title="분양 희망"
        count={posts.data && getTotalItems(posts.data)}
        create={{ href: '/wanted/write', label: '분양 희망 글 쓰기' }}
      />
      <ListState
        isPending={posts.isPending}
        isError={posts.isError}
        isEmpty={items.length === 0}
        loadingText="내 분양 희망 글을 불러오는 중이에요."
        errorText="내 분양 희망 글을 불러오지 못했어요."
        onRetry={() => void posts.refetch()}
        isRetrying={posts.isFetching}
        emptyText="아직 올린 분양 희망 글이 없어요."
        emptyAction={
          <Link href="/wanted/write" className={buttonVariants({ size: 'md' })}>
            분양 희망 글 쓰기
          </Link>
        }
      >
        <WantedPostList posts={items} />
      </ListState>
      <InfiniteScrollTrigger query={posts} />
    </div>
  )
}
