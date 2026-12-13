import { createInfiniteQuery, createQuery, STALE_TIME } from '@/shared/api'
import type { WantedPostListParams } from '@/shared/types'
import { getMyWantedPosts, getWantedPost, getWantedPosts } from './wanted-post.api'

export const wantedPostQueries = {
  all: () => ['wantedPost'] as const,

  list: (params: WantedPostListParams = {}) =>
    createInfiniteQuery({
      queryKey: [...wantedPostQueries.all(), 'list', params],
      queryFn: (page) => getWantedPosts(params, page),
      staleTime: STALE_TIME.DEFAULT,
    }),

  mine: () =>
    createInfiniteQuery({
      queryKey: [...wantedPostQueries.all(), 'mine'],
      queryFn: (page) => getMyWantedPosts(page),
      staleTime: STALE_TIME.DEFAULT,
    }),

  detail: (wantedPostId: string) =>
    createQuery({
      queryKey: [...wantedPostQueries.all(), 'detail', wantedPostId],
      queryFn: () => getWantedPost(wantedPostId),
      enabled: !!wantedPostId,
      staleTime: STALE_TIME.DEFAULT,
    }),
}
