'use client'

import { useQuery } from '@tanstack/react-query'
import { noticeQueries } from '@/entities/notice'
import { hidesLoadedContent, loadErrorView, type LoadErrorKind } from '@/shared/api'
import { formatDate } from '@/shared/lib/formatDate'
import { Badge, LoadErrorState } from '@/shared/ui'
import { NoticeDetailFrame, NoticeDetailLoading } from './NoticeDetailFrame'

// 공지 API 는 없는 공지를 404, 형식이 틀린 ID 를 400 으로 준다 — 둘 다 이 주소의 공지는 없다
const NOTICE_GONE: readonly LoadErrorKind[] = ['notFound', 'badRequest']

/** 공지사항 상세. GET /api/v2/notice/{noticeId} */
const NoticeDetailContent = ({ noticeId }: { noticeId: string }) => {
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    isFetching: isRetrying,
  } = useQuery(noticeQueries.detail(noticeId))

  if (isPending) return <NoticeDetailLoading />

  // 최신 응답으로 판단한다 — 보던 공지가 내려가면(없음) 캐시가 남아 있어도 본문을 내리고,
  // 일시 실패면 보던 본문을 그대로 둔 채 위에 작게 알린다
  const view = isError ? loadErrorView(error, NOTICE_GONE) : null
  const showContent = !!data && !hidesLoadedContent(view)
  const errorProps = {
    goneMessage: '삭제되었거나 찾을 수 없는 공지예요.',
    exit: { label: '공지사항 목록', href: '/notices' },
    failedMessage: '공지사항을 불러오지 못했어요.',
    onRetry: () => void refetch(),
    isRetrying,
    returnUrl: `/notices/${noticeId}`,
  }

  return (
    <NoticeDetailFrame>
      {view && (
        <LoadErrorState view={view} layout={showContent ? 'inline' : 'block'} {...errorProps} />
      )}

      {data && showContent && (
        <section className="rounded-xl border border-neutral-150 bg-white p-4 shadow-[0_7px_7px_rgba(55,55,55,0.06)] tab:p-6">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {data.isPinned && (
                <Badge variant="primaryFilled" size="md">
                  고정
                </Badge>
              )}
              <h1 className="truncate font-cafe24 text-lg text-neutral-850 tab:text-xl">
                {data.title}
              </h1>
            </div>
            <p className="text-xs font-medium text-neutral-700">
              {formatDate(data.publishedAt ?? data.createdAt)} · {data.authorName}
            </p>
          </div>

          <p className="mt-4 border-t border-neutral-150 pt-4 text-sm leading-[1.6] font-medium whitespace-pre-wrap text-neutral-850 tab:text-base">
            {data.content}
          </p>
        </section>
      )}
    </NoticeDetailFrame>
  )
}

export { NoticeDetailContent }
