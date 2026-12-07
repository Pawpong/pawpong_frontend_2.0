'use client'

import { useIsMutating, useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { breederQueries } from '@/entities/breeder'
import { adopterQueries } from '@/entities/adopter'
import { communityQueries } from '@/entities/community'
import { profileQueries, updateMyProfile } from '@/entities/profile'
import type { UpdateMyProfileRequest } from '@/shared/types'
import type { AuthReadSession } from '@/shared/api'
import { patchCachedItem } from '@/shared/lib/patchCachedItem'
import { followUser, unfollowUser, removeFollower } from './profile.api'

/** session 을 넘기면 그 계정 그대로일 때만 저장한다(프로필 편집 화면) */
export const useUpdateMyProfile = (session?: AuthReadSession | null) => {
  const qc = useQueryClient()
  return useMutation({
    meta: { activity: true },
    mutationFn: (data: UpdateMyProfileRequest) => updateMyProfile(data, session),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: profileQueries.me().queryKey })
    },
  })
}

const FOLLOW_MUTATION_KEY = ['profile', 'follow'] as const

const isAuthorCard = (value: unknown, userId: string): value is { isFollowingAuthor?: boolean } =>
  typeof value === 'object' &&
  value !== null &&
  'authorId' in value &&
  value.authorId === userId &&
  'isFollowingAuthor' in value

/**
 * 팔로우 관계가 바뀐 곳만 고친다 — 피드를 통째로 다시 받으면 내려 본 페이지 수만큼 요청이 나간다.
 * - 버튼 상태: 피드 카드(isFollowingAuthor)·대상 공개 홈(isFollowing)을 최종 상태로 바로 패치.
 *   서버의 followed/unfollowed 는 "이번에 바뀌었는지"라 이미 그 상태였어도 화면은 최종 상태가 맞다.
 * - 수: 대상 공개 홈은 refetchOnMount: false 라 닫혀 있어도 지금 다시 받고(팔로워 수),
 *   내 프로필(팔로잉 수)·내 팔로잉 목록·대상의 팔로워 목록만 무효화한다.
 */
const applyFollowChange = async (qc: QueryClient, userId: string, following: boolean) => {
  // 진행 중인 피드 요청(다음 쪽 등)은 끝날 때 시작 시점의 쪽들에 새 쪽을 붙여 저장해 이 패치를 덮는다 — 먼저 끊는다.
  // 끊긴 다음 쪽은 무한 스크롤 트리거가 다시 부른다. 첫 로딩(데이터 없음)까지 끊으면 멈추므로 뺀다 (좋아요 토글과 같은 기준)
  await qc.cancelQueries({
    queryKey: communityQueries.all(),
    predicate: (query) => query.state.data !== undefined,
  })
  qc.setQueriesData({ queryKey: communityQueries.all() }, (data) =>
    patchCachedItem(data, (value) =>
      isAuthorCard(value, userId) ? { ...value, isFollowingAuthor: following } : value,
    ),
  )
  const breederKey = breederQueries.publicProfile(userId).queryKey
  const adopterKey = adopterQueries.publicProfile(userId).queryKey
  qc.setQueryData(breederKey, (data) => data && { ...data, isFollowing: following })
  qc.setQueryData(adopterKey, (data) => data && { ...data, isFollowing: following })
  const myId = qc.getQueryData(profileQueries.me().queryKey)?.userId
  void Promise.all([
    // 브리더·입양자 중 실제로 받아 둔 쪽만 (공개 홈은 브리더로 먼저 물어봐 입양자면 실패 캐시가 남는다)
    ...[breederKey, adopterKey].map((queryKey) =>
      qc.invalidateQueries({
        queryKey,
        exact: true,
        refetchType: 'all',
        predicate: (query) => query.state.data !== undefined,
      }),
    ),
    ...invalidateFollowLists(qc, { followersOf: [userId], followingsOf: ids(myId) }),
  ])
}

/** 관계가 바뀐 사람들의 목록과 내 프로필(팔로워·팔로잉 수)만 — profile 루트에는 즐겨찾기 등 무관한 목록도 있다 */
const invalidateFollowLists = (
  qc: QueryClient,
  { followersOf = [], followingsOf = [] }: { followersOf?: string[]; followingsOf?: string[] },
) => [
  qc.invalidateQueries({ queryKey: profileQueries.me().queryKey }),
  ...followersOf.map((id) =>
    qc.invalidateQueries({ queryKey: profileQueries.followListKey('followers', id) }),
  ),
  ...followingsOf.map((id) =>
    qc.invalidateQueries({ queryKey: profileQueries.followListKey('followings', id) }),
  ),
]
const ids = (...values: (string | undefined)[]) => values.filter((value) => value !== undefined)

export const useFollowUser = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationKey: FOLLOW_MUTATION_KEY,
    mutationFn: (userId: string) => followUser(userId),
    onSuccess: (_data, userId) => applyFollowChange(qc, userId, true),
  })
}

export const useUnfollowUser = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationKey: FOLLOW_MUTATION_KEY,
    mutationFn: (userId: string) => unfollowUser(userId),
    onSuccess: (_data, userId) => applyFollowChange(qc, userId, false),
  })
}

/**
 * 이 사람에 대한 팔로우·취소가 진행 중인지 — 같은 작성자가 피드 여러 카드에 나와
 * 카드마다의 isPending 으로는 다른 카드에서 같은 요청을 또 보낼 수 있다.
 */
export const useIsFollowPending = (userId: string) =>
  useIsMutating({
    mutationKey: FOLLOW_MUTATION_KEY,
    predicate: (mutation) => mutation.state.variables === userId,
  }) > 0

/** 내 팔로워 삭제 (친구 목록 모달의 "삭제") */
export const useRemoveFollower = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (userId: string) => removeFollower(userId),
    // 상대가 나를 팔로우하던 관계 — 내 팔로워 목록과 상대의 팔로잉 목록이 바뀌고,
    // 내가 상대를 계속 팔로우 중이면 내 팔로잉 목록의 그 줄도 맞팔(isFollowedBy)이 꺼진다
    onSuccess: (_data, userId) => {
      const myId = qc.getQueryData(profileQueries.me().queryKey)?.userId
      void Promise.all(
        invalidateFollowLists(qc, {
          followersOf: ids(myId),
          followingsOf: ids(userId, myId),
        }),
      )
    },
  })
}
