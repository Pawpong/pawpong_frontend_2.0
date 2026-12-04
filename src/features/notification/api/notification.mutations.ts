'use client'

import {
  useMutation,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query'
import { notificationQueries } from '@/entities/notification'
import type {
  NotificationBulkDeleteFilter,
  NotificationResponseDto,
  PaginationResponse,
} from '@/shared/types'
import {
  markAsRead,
  markAllAsRead,
  deleteNotification,
  deleteAllNotifications,
} from './notification.api'

type NotificationPages = InfiniteData<PaginationResponse<NotificationResponseDto>>

const mapRows = (
  data: NotificationPages,
  map: (items: NotificationResponseDto[]) => NotificationResponseDto[],
): NotificationPages => ({
  ...data,
  pages: data.pages.map((page) => ({ ...page, items: map(page.items) })),
})

/**
 * 받아 둔 목록에서 그 알림 줄만 뺀다. 쪽 번호로 받는 목록이라 한 줄이 빠지면 서버에서는 다음 쪽 첫 줄이
 * 앞 쪽으로 당겨진다 — 그대로 다음 쪽을 받으면 그 한 줄을 영영 못 본다. 더 받을 쪽이 남은 목록만 서버와 다시
 * 맞추고(무한 스크롤 트리거는 그동안 예전 쪽 번호로 다음 쪽을 받지 않는다), 끝까지 받은 목록은 빼기만 한다.
 */
const removeRow = (qc: QueryClient, queryKey: QueryKey, notificationId: string) => {
  for (const [key, data] of qc.getQueriesData<NotificationPages>({ queryKey })) {
    const has = data?.pages.some((page) =>
      page.items.some((item) => item.notificationId === notificationId),
    )
    if (!data || !has) continue
    qc.setQueryData<NotificationPages>(
      key,
      (current) =>
        current &&
        mapRows(current, (items) => items.filter((item) => item.notificationId !== notificationId)),
    )
    if (data.pages.at(-1)?.pagination.hasNextPage)
      void qc.invalidateQueries({ queryKey: key, exact: true })
  }
}

// 삭제 응답에는 지운 알림의 읽음 여부가 없고 헤더·알림 화면에서 거의 동시에 처리할 수도 있어 -1 대신 개수만 다시 받는다
const refreshUnreadCount = (qc: QueryClient) =>
  qc.invalidateQueries({ queryKey: notificationQueries.unreadCount().queryKey })

export const useMarkAsRead = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (notificationId: string) => markAsRead(notificationId),
    onSuccess: ({ readAt }, notificationId) => {
      // 전체 목록: 줄은 그대로 두고 읽음 표시만
      qc.setQueriesData<NotificationPages>(
        { queryKey: notificationQueries.listKey(undefined) },
        (data) =>
          data &&
          mapRows(data, (items) =>
            items.map((item) =>
              item.notificationId === notificationId ? { ...item, isRead: true, readAt } : item,
            ),
          ),
      )
      // 안 읽음 목록(헤더 팝업 포함)에서는 빠지고, 읽음 목록에는 새 줄이 생긴다
      removeRow(qc, notificationQueries.listKey(false), notificationId)
      void qc.invalidateQueries({ queryKey: notificationQueries.listKey(true) })
      void refreshUnreadCount(qc)
    },
  })
}

export const useMarkAllAsRead = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: markAllAsRead,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: notificationQueries.all() })
    },
  })
}

export const useDeleteNotification = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (notificationId: string) => deleteNotification(notificationId),
    onSuccess: (_data, notificationId) => {
      removeRow(qc, notificationQueries.listsAll(), notificationId)
      void refreshUnreadCount(qc)
    },
  })
}

export const useDeleteAllNotifications = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (filter?: NotificationBulkDeleteFilter) => deleteAllNotifications(filter),
    onSuccess: async () => {
      // 삭제 전 진행 중이던 조회와 누적 페이지를 비우고 목록·헤더 배지를 함께 갱신한다.
      await qc.resetQueries({ queryKey: notificationQueries.all() }, { cancelRefetch: true })
    },
  })
}
