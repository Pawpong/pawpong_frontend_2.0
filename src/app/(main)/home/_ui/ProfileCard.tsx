'use client'

import { ActivityLevelBadge, toActivityLevel } from '@/entities/gamification'
import { MyLevelBadge } from '@/features/gamification'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  useInfiniteQuery,
  type InfiniteData,
  type UseInfiniteQueryResult,
} from '@tanstack/react-query'
import {
  Button,
  buttonVariants,
  ShareButton,
  LocationText,
  ProfileAvatar,
  FollowersModal,
  LoginPromptModal,
  CtaModal,
  type FollowList,
  type FollowTab,
  type FollowUser,
} from '@/shared/ui'
import { cn } from '@/shared/lib/cn'
import { normalizeApiError } from '@/shared/api'
import { formatBreederLocation } from '@/shared/lib/formatBreederLocation'
import { profileQueries } from '@/entities/profile'
import { useLoginGuard } from '@/shared/lib/useLoginGuard'
import { useFollowUser, useUnfollowUser, useRemoveFollower } from '@/features/profile'
import { useCreateOrGetChatRoom } from '@/features/send-message'
import type {
  AdopterPublicProfile,
  BreederPublicProfile,
  FollowUserCard,
  PaginationResponse,
} from '@/shared/types'
import { PublicProfileActions } from './PublicProfileActions'
import { homeShareProps } from '../_lib/homeShareProps'

// 백엔드 FollowUserCard → 모달이 쓰는 FollowUser (맞팔 여부는 두 플래그 조합)
const toFollowUser = (card: FollowUserCard): FollowUser => ({
  id: card.userId,
  nickname: card.nickname,
  profileImageUrl: card.profileImageUrl,
  bio: card.bio,
  mutual: card.isFollowing && card.isFollowedBy,
})

// 팔로워/팔로잉 두 쿼리를 모달 한 탭의 목록·상태로 바꾼다
type FollowListQuery = UseInfiniteQueryResult<InfiniteData<PaginationResponse<FollowUserCard>>>

const toFollowList = (query: FollowListQuery, count: number): FollowList => ({
  users: (query.data?.pages ?? []).flatMap((page) => page.items.map(toFollowUser)),
  count,
  isPending: query.isPending,
  isError: query.isError,
  onRetry: () => void query.refetch(),
  isRetrying: query.isRefetching,
  hasMore: query.hasNextPage,
  isLoadingMore: query.isFetchingNextPage,
  isLoadMoreError: query.isFetchNextPageError,
  onLoadMore: () => void query.fetchNextPage(),
})

/**
 * strip  — 가로 한 줄 (아바타 | 이름·카운트·소개 | 액션). 공개 홈처럼 폭이 넉넉한 자리.
 * sidebar — PC 2단 레이아웃의 좁은 좌측 컬럼에서 세로로 쌓는다 (블로그형 마이홈).
 */
type ProfileCardLayout = 'strip' | 'sidebar'

interface ProfileCardBaseProps {
  profile: AdopterPublicProfile
  mode?: 'mine' | 'other'
  layout?: ProfileCardLayout
}

interface ProfileCardBreederProps {
  profile: BreederPublicProfile
  mode: 'breeder' | 'mine-breeder'
  layout?: ProfileCardLayout
}

type ProfileCardProps = ProfileCardBaseProps | ProfileCardBreederProps

// 팔로워·팔로잉 숫자 — 누른 쪽 탭으로 목록을 연다
const FollowCounts = ({
  followerCount,
  followingCount,
  onOpen,
}: {
  followerCount: number
  followingCount: number
  onOpen: (tab: FollowTab) => void
}) => (
  <span className="flex items-center gap-1">
    <Button intent="ghost" size="inline" onClick={() => onOpen('followers')}>
      <span className="font-medium text-neutral-700">팔로워</span>
      <span className="font-semibold text-neutral-850">{followerCount}</span>
    </Button>
    <span aria-hidden className="text-neutral-300">
      ·
    </span>
    <Button intent="ghost" size="inline" onClick={() => onOpen('following')}>
      <span className="font-medium text-neutral-700">팔로잉</span>
      <span className="font-semibold text-neutral-850">{followingCount}</span>
    </Button>
  </span>
)

/* ── mode별 하단 액션 (디자인: pill border 버튼) ── */

// 팔로우·메시지 공통 폭 — flex-1 로 컨테이너 폭을 나눠 갖는다.
// 좁은 PC 사이드바에서도 두 버튼이 같은 폭으로 나란히 놓인다
const ACTION_LAYOUT = 'flex min-w-0 flex-1'

/* ── 남의 홈에서 보이는 액션 (Figma 3349-2026986) ── */

// 흰 배경 + 테두리(secondary). 팔로우와 나란히, 내 홈 프로필 편집·공유와 같은 높이(md)로 둔다.
// 누르면 채팅방 생성(또는 기존 방 조회) 후 /chat 으로 이동
const MessageButton = ({ targetId }: { targetId: string }) => {
  const router = useRouter()
  const { guard, isPromptOpen, setPromptOpen } = useLoginGuard()
  const [isErrorOpen, setErrorOpen] = useState(false)
  const { mutate: startChat, isPending } = useCreateOrGetChatRoom()

  return (
    <>
      <div className={ACTION_LAYOUT}>
        <Button
          intent="secondary"
          size="md"
          disabled={isPending}
          onClick={guard(() =>
            startChat(
              { counterpartUserId: targetId },
              {
                onSuccess: (room) => router.push(`/chat?roomId=${room.roomId}`),
                onError: () => setErrorOpen(true),
              },
            ),
          )}
          width="full"
        >
          메시지
        </Button>
      </div>
      <LoginPromptModal
        open={isPromptOpen}
        onOpenChange={setPromptOpen}
        description="로그인하고 메시지를 보내보세요."
      />
      <CtaModal
        open={isErrorOpen}
        onOpenChange={setErrorOpen}
        title="채팅방을 열지 못했어요"
        description="잠시 후 다시 시도해주세요."
        actions={[{ label: '확인', intent: 'primary', onClick: () => setErrorOpen(false) }]}
      />
    </>
  )
}

interface VisitorActionsProps {
  /** 팔로우 대상 — 입양자는 userId, 브리더는 breederId (백엔드 팔로우 대상은 양쪽 모두 허용) */
  targetId: string
  isFollowing: boolean
}

// 팔로우는 메시지와 아래 줄의 폭을 반씩 나누고 같은 높이(md)로 둔다.
// 처리 중 문구·에러 안내가 있어 공통 FollowButton 대신 직접 쓴다
const FollowActionButton = ({ targetId, isFollowing }: VisitorActionsProps) => {
  const follow = useFollowUser()
  const unfollow = useUnfollowUser()
  const isPending = follow.isPending || unfollow.isPending
  const { guard, isPromptOpen, setPromptOpen } = useLoginGuard()
  const error = follow.error ?? unfollow.error

  return (
    <div className={cn(ACTION_LAYOUT, 'flex-col gap-1')}>
      <Button
        intent={isFollowing ? 'secondary' : 'primary'}
        size="md"
        disabled={isPending}
        onClick={guard(() => (isFollowing ? unfollow : follow).mutate(targetId))}
        width="full"
      >
        {isPending ? '처리 중…' : isFollowing ? '팔로잉' : '팔로우'}
      </Button>
      {error && (
        <p role="alert" className="text-xs text-error-600">
          {normalizeApiError(error, '팔로우를 변경하지 못했어요.').message}
        </p>
      )}
      <LoginPromptModal
        open={isPromptOpen}
        onOpenChange={setPromptOpen}
        description="로그인하고 팔로우해보세요."
      />
    </div>
  )
}

/* ── ProfileCard ── */

const ProfileCard = ({ profile, mode = 'mine', layout = 'strip' }: ProfileCardProps) => {
  // 세로 배치는 2단(tab+)에서만 — 모바일은 두 레이아웃 모두 같은 가로 스트립이다
  const isSidebar = layout === 'sidebar'
  const [followOpen, setFollowOpen] = useState(false)
  const [followTab, setFollowTab] = useState<FollowTab>('followers')
  const openFollowList = (tab: FollowTab) => {
    setFollowTab(tab)
    setFollowOpen(true)
  }

  // 브리더 판별을 한 곳에서 — 이전엔 'isFavorited' in / 'breederId' in /
  // 'businessLocation' in 으로 같은 판정을 네 번 했다 (타입 단언 없이 in-내로잉)
  const breederProfile = 'businessLocation' in profile ? profile : null
  const profileUserId = breederProfile?.breederId ?? (profile as AdopterPublicProfile).userId
  const isFollowing = breederProfile?.isFollowing ?? (profile as AdopterPublicProfile).isFollowing
  const isVisitor = mode === 'other' || mode === 'breeder'
  const NameTag = isVisitor ? 'h1' : 'p'

  // 목록은 모달을 열 때만 받는다 (홈 진입 시 선요청 없음). 남의 홈도 그 사람의 목록을 그대로 보여준다
  const followersQuery = useInfiniteQuery(profileQueries.followers(profileUserId, followOpen))
  const followingsQuery = useInfiniteQuery(profileQueries.followings(profileUserId, followOpen))
  const { mutate: unfollow } = useUnfollowUser()
  const { mutate: removeFollower } = useRemoveFollower()
  // 특별시·광역시는 city/district 가 사실상 같은 지역이라(서울특별시/서울시) 그대로
  // 이어 붙이면 중복 표시된다 — 브리더 탐색 카드에서 고친 것과 같은 기준을 여기서도 적용
  const locationText = breederProfile
    ? formatBreederLocation(
        breederProfile.businessLocation.city,
        breederProfile.businessLocation.district,
      )
    : null

  // 남의 홈 즐겨찾기·공유(+브리더 홈은 ⋯ 신고) — 2단(tab+)은 아바타 줄 오른쪽, 모바일은 상단 바가 같은 묶음을 갖는다.
  // 내 홈 공유는 아이콘 대신 프로필 편집 옆 '내 홈 공유' 버튼이 맡는다
  const profileActions = isVisitor && <PublicProfileActions profile={profile} />

  return (
    <>
      {/* 아바타 줄(아바타 · 이름/메타) → 소개(풀폭) → 남의 홈 팔로우·메시지 / 내 홈 편집·공유.
          소개를 아바타 옆 좁은 칸에 두면 한 줄로 잘려서, 아바타 줄 아래 전체 폭으로 내렸다.
          즐겨찾기·공유·신고는 모바일 상단 바, 2단(tab+)은 아바타 줄 오른쪽의 PublicProfileActions 가 맡는다.
          sidebar 레이아웃은 2단(tab+)에서만 세로로 쌓는다. 1단(모바일)에서는 폭 제한 없이 페이지 공통 여백을 따른다 —
          672px 제한이 있으면 704~767px 폭에서 카드만 헤더·탭·목록보다 안쪽으로 들어간다. */}
      <div
        className={cn(
          'flex w-full flex-col gap-3',
          isSidebar ? 'tab:gap-4' : 'mx-auto max-w-168 pc:max-w-[48.75rem]',
        )}
      >
        <div
          className={cn(
            'flex min-w-0 items-center gap-3 pc:gap-4',
            isSidebar && 'tab:flex-col tab:items-stretch',
          )}
        >
          {isSidebar ? (
            <div className="flex shrink-0 items-start tab:w-full tab:justify-between">
              <ProfileAvatar
                size="responsiveProfile"
                src={profile.profileImageUrl}
                alt={profile.nickname}
                className="shrink-0 tab:size-20 pc:size-24"
              />
              <div className="hidden tab:block">{profileActions}</div>
            </div>
          ) : (
            <ProfileAvatar
              size="responsiveProfile"
              src={profile.profileImageUrl}
              alt={profile.nickname}
              className="shrink-0"
            />
          )}
          <div className="flex w-full min-w-0 flex-1 flex-col gap-0.5">
            {/* 이름 앞에 레벨 배지 그림만 붙인다 (남의 홈도 같은 자리). 긴 이름은 이름만 줄인다 */}
            <div className="flex min-w-0 items-center gap-1.5">
              {/* 입양자 'mine'·브리더 'mine-breeder' 모두 내 홈이다 */}
              {/* 레벨은 프로필 응답에 함께 실려 와 이름과 같이 뜬다 (따로 요청하지 않음) */}
              {isVisitor ? (
                <ActivityLevelBadge level={toActivityLevel(profile.level)} showFamily interactive />
              ) : (
                <MyLevelBadge level={toActivityLevel(profile.level)} />
              )}
              {/* 공개 홈은 이 이름이 화면의 대표 제목(h1) — 모양은 그대로 */}
              <NameTag className="min-w-0 truncate text-lg leading-[1.5] font-semibold text-neutral-850 pc:text-xl">
                {profile.nickname}
              </NameTag>
            </div>
            {/* 메타 한 줄 — 지역 · 팔로워 N · 팔로잉 N (좁으면 다음 줄로 넘긴다) */}
            <div className="flex min-w-0 flex-wrap items-center gap-x-1">
              {locationText && (
                <>
                  <LocationText location={locationText} tone="muted" />
                  <span aria-hidden className="text-neutral-300">
                    ·
                  </span>
                </>
              )}
              <FollowCounts
                followerCount={profile.followerCount}
                followingCount={profile.followingCount}
                onOpen={openFollowList}
              />
            </div>
          </div>
        </div>

        {/* 소개 — 아바타 줄 아래 전체 폭, 세 줄까지 */}
        {profile.bio && (
          <p className="line-clamp-3 text-sm leading-[1.5] font-medium break-words whitespace-pre-line text-neutral-700">
            {profile.bio}
          </p>
        )}

        {/* 내 홈 — 프로필 편집 · 내 홈 공유. 남의 홈 팔로우·메시지 줄과 같은 배치·버튼 모양(secondary).
            앱은 '마이' 헤더의 연필·공유 아이콘(MyHomeHeaderActions)이 대신해 숨긴다 */}
        {!isVisitor && (
          <div
            className={cn(
              'flex w-full shrink-0 items-center gap-2.5 in-data-app:hidden pc:gap-3',
              isSidebar ? 'tab:w-full' : 'pc:w-auto',
            )}
          >
            <div className={ACTION_LAYOUT}>
              <Link
                href="/profile/edit"
                className={buttonVariants({ intent: 'secondary', size: 'md', width: 'full' })}
              >
                프로필 편집
              </Link>
            </div>
            <div className={ACTION_LAYOUT}>
              <ShareButton trigger="button" label="내 홈 공유" {...homeShareProps(profile)} />
            </div>
          </div>
        )}

        {/* 남의 홈 팔로우·메시지 — 같은 폭으로 나란히, 낮은 높이 유지 */}
        {isVisitor && (
          <div className="flex w-full items-start gap-2.5 pc:gap-3">
            <FollowActionButton targetId={profileUserId} isFollowing={isFollowing} />
            <MessageButton targetId={profileUserId} />
          </div>
        )}
      </div>

      <FollowersModal
        open={followOpen}
        onOpenChange={setFollowOpen}
        title={profile.nickname}
        tab={followTab}
        onTabChange={setFollowTab}
        lists={{
          followers: toFollowList(followersQuery, profile.followerCount),
          following: toFollowList(followingsQuery, profile.followingCount),
        }}
        // 남의 홈은 보기만 한다 — 삭제·팔로우 취소는 내 목록에서만
        onRemoveFollower={isVisitor ? undefined : removeFollower}
        onUnfollow={isVisitor ? undefined : unfollow}
        getProfileHref={(id) => `/home/${id}`}
      />
    </>
  )
}

export { ProfileCard }
