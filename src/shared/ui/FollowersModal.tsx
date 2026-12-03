'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CloseIcon } from '@/shared/assets'
import {
  Dialog,
  DialogBareContent,
  DialogBareTitle,
  DialogClose,
  DialogOverlay,
  DialogPortal,
} from './Dialog'
import { ProfileAvatar } from './ProfileAvatar'
import { Button } from './Button'
import { FollowButton } from './FollowButton'
import { IconButton } from './IconButton'
import { NavigationBar } from './NavigationBar'
import { InfiniteScrollTrigger } from './InfiniteScrollTrigger'
import { ListState } from './ListState'
import { SkeletonBlock } from './Skeleton'
import { Tabs, TabsList, TabsTrigger } from './Tabs'
import { CtaModal } from './CtaModal'

interface FollowUser {
  id: string
  nickname: string
  profileImageUrl?: string
  /** 한 줄 소개 (없으면 빈 문자열) */
  bio?: string
  /** 팔로잉 탭에서 맞팔 여부 — true면 "맞팔로잉"(다크), false면 "팔로잉"(아웃라인) */
  mutual?: boolean
}

type FollowTab = 'followers' | 'following'

/** 탭 하나의 목록과 불러오기 상태 */
interface FollowList {
  users: FollowUser[]
  /** 탭에 표시할 총 개수 (불러온 목록 길이와 다를 수 있음) */
  count: number
  isPending: boolean
  isError: boolean
  onRetry: () => void
  isRetrying: boolean
  hasMore: boolean
  isLoadingMore: boolean
  /** 다음 페이지 요청 실패 — 자동 요청을 멈추고 다시 시도로 바꾼다 */
  isLoadMoreError: boolean
  onLoadMore: () => void
}

interface FollowersModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 누구의 목록인지 — 창 제목 */
  title: string
  tab: FollowTab
  onTabChange: (tab: FollowTab) => void
  lists: Record<FollowTab, FollowList>
  /** 내 목록에서만 넘긴다 — 없으면 보기 전용(남의 홈) */
  onRemoveFollower?: (userId: string) => void
  onUnfollow?: (userId: string) => void
  getProfileHref: (userId: string) => string
}

const TAB_LABEL: Record<FollowTab, string> = { followers: '팔로워', following: '팔로잉' }

const EMPTY_TEXT: Record<FollowTab, string> = {
  followers: '아직 팔로워가 없어요',
  following: '아직 팔로우하는 사람이 없어요',
}

type ConfirmMode = 'remove' | 'unfollow'

const CONFIRM: Record<ConfirmMode, { question: string; actionLabel: string }> = {
  // 이름 뒤에 바로 붙는 문구 — "히영님을 팔로워에서 삭제할까요?"
  remove: { question: '을 팔로워에서 삭제할까요?', actionLabel: '삭제' },
  unfollow: { question: '의 팔로우를 취소할까요?', actionLabel: '팔로우 취소' },
}

// 목록 한 줄과 같은 틀의 빈 칸 — 불러오는 동안 화면이 출렁이지 않게
const RowsSkeleton = () => (
  <div role="status" className="flex flex-col gap-1">
    <span className="sr-only">목록을 불러오고 있어요</span>
    {Array.from({ length: 6 }, (_, index) => (
      <div key={index} className="flex items-center gap-3 py-2">
        <SkeletonBlock className="size-10 shrink-0 rounded-full" />
        <div className="flex flex-1 flex-col gap-1.5">
          <SkeletonBlock className="h-4 w-24 rounded" />
          <SkeletonBlock className="h-3 w-40 rounded" />
        </div>
      </div>
    ))}
  </div>
)

/**
 * 팔로워·팔로잉 목록 — 모바일·태블릿은 전체 화면, PC 는 가운데 카드.
 * 내 홈은 팔로워 삭제·팔로우 취소를 하고, 남의 홈은 보기만 한다.
 */
const FollowersModal = ({
  open,
  onOpenChange,
  title,
  tab,
  onTabChange,
  lists,
  onRemoveFollower,
  onUnfollow,
  getProfileHref,
}: FollowersModalProps) => {
  // 확인 모달 대상 — remove(팔로워 삭제) / unfollow(팔로우 취소)
  const [pending, setPending] = useState<{ user: FollowUser; mode: ConfirmMode } | null>(null)
  const list = lists[tab]

  const renderAction = (user: FollowUser) => {
    if (tab === 'followers' && onRemoveFollower)
      return (
        <Button intent="secondary" size="sm" onClick={() => setPending({ user, mode: 'remove' })}>
          삭제
        </Button>
      )
    if (tab === 'following' && onUnfollow)
      return (
        <div className="flex w-[4.5625rem] shrink-0">
          <FollowButton
            status={user.mutual ? 'mutual' : 'following'}
            onClick={() => setPending({ user, mode: 'unfollow' })}
            width="full"
          />
        </div>
      )
    return null
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogPortal>
          <DialogOverlay className="bg-black/60" />
          <DialogBareContent
            // 설명 텍스트가 없는 모달 — Radix의 aria-describedby 누락 경고를 명시적으로 끔
            aria-describedby={undefined}
            onOpenAutoFocus={(event) => event.preventDefault()}
            className="fixed inset-0 z-modal flex flex-col overflow-hidden bg-white pt-[env(safe-area-inset-top)] lap:inset-auto lap:top-1/2 lap:left-1/2 lap:h-[min(40rem,85vh)] lap:w-[min(30rem,calc(100vw-2rem))] lap:-translate-x-1/2 lap:-translate-y-1/2 lap:rounded-[1.25rem] lap:pt-0 lap:shadow-[0_7px_7px_0_rgba(55,55,55,0.1)]"
          >
            <DialogBareTitle className="sr-only">{`${title} 팔로워·팔로잉`}</DialogBareTitle>

            {/* 모바일·태블릿: 뒤로가기 + 이름 */}
            {/* 전체 화면이라 페이지 상단 바와 같은 높이를 준다 — 기본 높이는 화면 맨 위에 붙어 보인다 */}
            <NavigationBar
              title={title}
              onBack={() => onOpenChange(false)}
              height="top"
              className="shrink-0 px-4 tab:px-6 lap:hidden"
            />
            {/* pc: 이름 + 닫기 */}
            <div className="hidden shrink-0 items-center justify-between px-6 pt-5 pb-2 lap:flex">
              <p className="truncate text-base leading-[1.5] font-bold text-neutral-850">{title}</p>
              <DialogClose asChild>
                <IconButton size="sm" edge="end" aria-label="닫기">
                  <CloseIcon className="size-5" />
                </IconButton>
              </DialogClose>
            </div>

            {/* 탭 위 여백은 공통 탭 바(TabBar)와 같다 */}
            <Tabs
              value={tab}
              onValueChange={(value) => onTabChange(value as FollowTab)}
              className="shrink-0 border-b border-neutral-150 px-4 pt-3 tab:px-6 tab:pt-4 lap:pt-2"
            >
              <TabsList variant="underline" aria-label="팔로워·팔로잉">
                {(Object.keys(TAB_LABEL) as FollowTab[]).map((value) => (
                  <TabsTrigger key={value} value={value} variant="underline" size="compact">
                    {TAB_LABEL[value]} {lists[value].count}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            {/* 앱 탭 바는 WebView 위에 앱이 그려 덮을 수 없다 — 탭 바 높이만큼 아래를 비워 마지막 줄이 가려지지 않게 한다 */}
            <div className="flex-1 overflow-y-auto px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] in-data-native-tabs:pb-[calc(4.75rem+env(safe-area-inset-bottom))] tab:px-6 lap:pb-4">
              <ListState
                isPending={list.isPending}
                isError={list.isError}
                isEmpty={list.users.length === 0}
                loadingText="목록을 불러오고 있어요"
                loadingFallback={<RowsSkeleton />}
                errorText="목록을 불러오지 못했어요"
                emptyText={EMPTY_TEXT[tab]}
                onRetry={list.onRetry}
                isRetrying={list.isRetrying}
              >
                <ul className="flex flex-col gap-1">
                  {list.users.map((user) => (
                    <li key={user.id} className="flex items-center gap-3">
                      <Link
                        href={getProfileHref(user.id)}
                        className="-mx-2 flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-2 focus-ring transition-colors hover:bg-neutral-50"
                      >
                        <ProfileAvatar
                          size="medium"
                          src={user.profileImageUrl}
                          alt=""
                          className="shrink-0"
                        />
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate text-sm leading-[1.5] font-semibold text-neutral-850">
                            {user.nickname}
                          </span>
                          {user.bio && (
                            <span className="truncate text-xs leading-[1.5] text-neutral-700">
                              {user.bio}
                            </span>
                          )}
                        </span>
                      </Link>
                      {renderAction(user)}
                    </li>
                  ))}
                </ul>
                <InfiniteScrollTrigger
                  onIntersect={list.onLoadMore}
                  hasNextPage={list.hasMore}
                  isFetchingNextPage={list.isLoadingMore}
                  isError={list.isLoadMoreError}
                />
              </ListState>
            </div>
          </DialogBareContent>
        </DialogPortal>
      </Dialog>

      {/* 팔로워 삭제 / 팔로우 취소 확인 (공통 CtaModal) */}
      <CtaModal
        open={!!pending}
        onOpenChange={(o) => !o && setPending(null)}
        showClose={false}
        iconBare
        icon={
          pending && (
            <ProfileAvatar
              size="large"
              src={pending.user.profileImageUrl}
              alt={pending.user.nickname}
            />
          )
        }
        title={
          <>
            <span className="font-bold">{pending?.user.nickname}님</span>
            {pending && CONFIRM[pending.mode].question}
          </>
        }
        titleClassName="text-base"
        direction="responsive"
        actions={[
          {
            label: pending ? CONFIRM[pending.mode].actionLabel : '',
            intent: 'danger',
            onClick: () => {
              if (!pending) return
              const confirmAction = pending.mode === 'unfollow' ? onUnfollow : onRemoveFollower
              confirmAction?.(pending.user.id)
              setPending(null)
            },
          },
          {
            label: '취소',
            intent: 'secondary',
            onClick: () => setPending(null),
          },
        ]}
      />
    </>
  )
}

export {
  FollowersModal,
  type FollowersModalProps,
  type FollowUser,
  type FollowTab,
  type FollowList,
}
