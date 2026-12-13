'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import {
  toWantedPostLabels,
  WantedPostStatusLabel,
  wantedPostQueries,
} from '@/entities/wanted-post'
import { useDeleteWantedPost, WantedPostOwnerBar } from '@/features/wanted-post'
import { normalizeApiError } from '@/shared/api'
import { TEXT } from '@/shared/config'
import { formatRelativeTime } from '@/shared/lib/formatRelativeTime'
import { useAuthStatus } from '@/shared/lib/useAuthStatus'
import { AsyncState, DeleteConfirmModal, NavigationBar, OwnerActionsMenu } from '@/shared/ui'
import { WantedPostContactBar } from './WantedPostContactBar'

const LIST_HREF = '/explore?type=wanted'

interface WantedPostDetailProps {
  wantedPostId: string
  /** 보는 사람 역할을 정해서 그릴 때. 없으면 로그인 쿠키를 따른다 */
  viewerRole?: string | null
}

export const WantedPostDetail = ({ wantedPostId, viewerRole }: WantedPostDetailProps) => {
  const authRole = useAuthStatus().userRole
  const role = viewerRole === undefined ? authRole : viewerRole
  const router = useRouter()
  const [deleting, setDeleting] = useState(false)
  const remove = useDeleteWantedPost(wantedPostId)
  const detail = useQuery({
    ...wantedPostQueries.detail(wantedPostId),
    throwOnError: false,
  })
  const post = detail.data

  if (!post) {
    return (
      <>
        <NavigationBar title="분양 희망" backHref={LIST_HREF} />
        <AsyncState
          status={detail.isError ? 'error' : 'loading'}
          message={
            detail.isError
              ? '분양 희망 글을 불러오지 못했어요.'
              : '분양 희망 글을 불러오는 중이에요.'
          }
          onRetry={detail.isError ? () => void detail.refetch() : undefined}
          isRetrying={detail.isFetching}
        />
      </>
    )
  }

  const labels = toWantedPostLabels(post)
  const rows = [
    ['찾는 동물', labels.petType],
    ['품종', labels.breeds],
    ['성별', labels.gender],
    ['희망 시기', labels.timing],
    ['지역', labels.region],
    ['반려 경험', labels.experience],
  ]

  const ownerMenu = post.isMine && (
    <OwnerActionsMenu
      ariaLabel="내 분양 희망 글 메뉴"
      onEdit={() => router.push(`/wanted/${post.id}/edit`)}
      onDelete={() => setDeleting(true)}
    />
  )

  return (
    <article className="pb-20 tab:pb-[5.875rem]">
      <NavigationBar title="분양 희망" backHref={LIST_HREF} right={ownerMenu} />

      {/* 상단 바는 틀 폭, 본문은 공지 상세·알림처럼 가운데 칸 */}
      <div className="mx-auto w-full max-w-[59.25rem]">
        <header className="flex flex-col items-start gap-2 py-3">
          <div className="flex w-full items-center justify-between">
            <WantedPostStatusLabel status={post.status} />
            {/* PC 는 제목 바가 없어 내 글 메뉴를 여기에 둔다 */}
            {ownerMenu && <div className="hidden lap:block">{ownerMenu}</div>}
          </div>
          <h1 className="mt-1 text-2xl leading-tight font-bold break-words text-neutral-850 tab:text-[1.75rem]">
            {labels.title}
          </h1>
          <p className="text-xs text-neutral-700 tab:text-sm">
            {[formatRelativeTime(post.createdAt), `연락 ${post.contactCount}`].join(' · ')}
          </p>
        </header>

        <section
          className="mt-6 rounded-xl bg-neutral-50 p-4 tab:p-6"
          aria-labelledby="wanted-conditions"
        >
          <h2 id="wanted-conditions" className="text-sm font-bold text-neutral-850">
            희망 조건
          </h2>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 tab:grid-cols-3">
            {rows.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-neutral-700">{label}</dt>
                <dd className={`${TEXT.body} mt-1 break-words`}>{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {post.intro && (
          <p className="mt-6 text-base leading-relaxed break-words whitespace-pre-wrap text-neutral-850">
            {post.intro}
          </p>
        )}
      </div>

      {post.isMine ? (
        <WantedPostOwnerBar post={post} />
      ) : (
        <WantedPostContactBar post={post} isBreeder={role === 'breeder'} />
      )}

      <DeleteConfirmModal
        open={deleting}
        onOpenChange={setDeleting}
        target="분양 희망 글"
        isPending={remove.isPending}
        errorMessage={remove.error && normalizeApiError(remove.error, '삭제하지 못했어요.').message}
        onConfirm={() => remove.mutate(undefined, { onSuccess: () => router.replace(LIST_HREF) })}
      />
    </article>
  )
}
