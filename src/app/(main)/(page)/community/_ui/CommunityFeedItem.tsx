'use client'

import { memo } from 'react'
import { ActivityLevelBadge, toActivityLevel } from '@/entities/gamification'
import { toCommunityPreviewProps } from '@/entities/community'
import { ConnectedFeedCard } from '@/features/community'
import type { CommunityDiscoveryFilters, CommunityPostCard } from '@/shared/types'
import { CommunityFeedMeta } from './CommunityFeedMeta'
import { FeedFollowButton } from './FeedFollowButton'

interface CommunityFeedItemProps {
  /** 쿼리 캐시의 글 원본 — 새 페이지가 붙어도 기존 글은 같은 객체라 이 카드는 다시 그리지 않는다 */
  post: CommunityPostCard
  isMine: boolean
  preload: boolean
  experienceEnabled: boolean
  guard: (action: () => void) => () => void
  topicLabel: (key: string) => string
  onFilter: (filters: CommunityDiscoveryFilters) => void
  onEdit: (postId: string) => void
  onDelete: (postId: string) => void
}

/**
 * 커뮤니티 피드 한 장. 배지·메타·팔로우처럼 매번 새로 만들어지는 값은 여기 안에서 만들고,
 * 부모는 글 원본과 고정된 함수만 넘긴다 — 그래야 memo 가 새 페이지가 붙을 때 기존 카드를 건너뛴다.
 */
const CommunityFeedItem = memo(function CommunityFeedItem({
  post,
  isMine,
  preload,
  experienceEnabled,
  guard,
  topicLabel,
  onFilter,
  onEdit,
  onDelete,
}: CommunityFeedItemProps) {
  return (
    <ConnectedFeedCard
      preload={preload}
      guard={guard}
      // 작성자 레벨은 글 목록 응답에 함께 실려 와 글과 같이 뜬다 (대표 배지 줄은 카드에서 뺀 그대로)
      nameLeading={<ActivityLevelBadge level={toActivityLevel(post.authorActivity?.level)} />}
      mediaLayout={post.experience?.topics.includes('question') ? 'compact' : 'photo'}
      metaSlot={
        experienceEnabled ? (
          <CommunityFeedMeta
            experience={post.experience}
            topicLabel={topicLabel}
            onFilter={onFilter}
          />
        ) : undefined
      }
      {...toCommunityPreviewProps(post)}
      onEdit={isMine ? () => onEdit(post.postId) : undefined}
      onDelete={isMine ? () => onDelete(post.postId) : undefined}
      followAction={
        <FeedFollowButton
          userId={post.authorId}
          isFollowing={post.isFollowingAuthor ?? false}
          guard={guard}
        />
      }
    />
  )
})

export { CommunityFeedItem }
