import { createQuery, createInfiniteQuery, STALE_TIME, toUnavailable } from '@/shared/api'
import type { Notice } from '@/shared/types'
import { getNoticeList, getNoticeDetail } from './notice.api'

export const noticeQueries = {
  all: () => ['notice'] as const,

  list: (limit = 10) =>
    createInfiniteQuery<Notice>({
      queryKey: [...noticeQueries.all(), 'list', limit],
      queryFn: (page) => getNoticeList(page, limit),
      staleTime: STALE_TIME.LONG,
    }),

  detail: (noticeId: string) =>
    createQuery({
      queryKey: [...noticeQueries.all(), 'detail', noticeId],
      // 없는 공지는 404, 형식이 틀린 ID 는 400 — 둘 다 이 주소의 공지는 없다
      queryFn: () => getNoticeDetail(noticeId).catch(toUnavailable(['notFound', 'badRequest'])),
      enabled: !!noticeId,
      staleTime: STALE_TIME.LONG,
    }),
}
