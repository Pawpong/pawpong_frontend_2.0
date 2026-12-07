'use client'

import { memo } from 'react'
import {
  ActivityLevelBadge,
  toActivityLevel,
  type KnownActivityLevel,
} from '@/entities/gamification'
import { Badge, MediaCard } from '@/shared/ui'
import { formatJoinedBreederLocation } from '@/shared/lib/formatBreederLocation'
import { FavoriteBreederIconButton } from './FavoriteBreederIconButton'
import type { Breeder, FavoriteBreeder } from '@/shared/types'

interface BreederCardProps {
  level?: KnownActivityLevel | null
  breeder: FavoriteBreeder
  showPopularBadge?: boolean
  preload?: boolean
}

/** 브리더 카드 — 즐겨찾기 탭·브리더 탐색 공용. 모양은 MediaCard 가 정하고 여기서는 내용만 넘긴다. */
const BreederCard = ({ breeder, level, showPopularBadge, preload = false }: BreederCardProps) => (
  <MediaCard
    href={`/home/${breeder.id}`}
    thumbnailUrl={breeder.imageUrl ?? undefined}
    alt={breeder.nickname}
    title={breeder.nickname}
    description={formatJoinedBreederLocation(breeder.location)}
    titleLeading={<ActivityLevelBadge level={level} />}
    badge={
      showPopularBadge && (
        <Badge variant="primaryOutline" size="responsive">
          인기
        </Badge>
      )
    }
    preload={preload}
    action={
      <FavoriteBreederIconButton
        breederId={breeder.id}
        isFavorited={!!breeder.isFavorited}
        size="card"
      />
    }
  />
)

// Breeder(탐색 목록 응답) → BreederCard 뷰 모델
const toBreederCardModel = (breeder: Breeder): FavoriteBreeder => ({
  id: breeder.breederId,
  nickname: breeder.breederName,
  imageUrl: breeder.profileImage ?? breeder.representativePhotos[0] ?? null,
  badges: [],
  isBreeding: breeder.isAdoptionAvailable,
  location: breeder.location,
  date: breeder.createdAt,
  isFavorited: breeder.isFavorited,
})

/**
 * 탐색 목록 응답(Breeder) 한 장 — 브리더 탐색과 홈 미리보기(같은 탐색 조회)가 같이 쓴다.
 * 쿼리 캐시의 원본을 받아 안에서 카드 모델·레벨을 만든다. 새 페이지가 붙어도 기존 원본은 같은 객체라
 * memo 가 기존 카드를 건너뛴다. 관심 여부·공개 레벨은 탐색 응답에 함께 온다(레벨 공개가 꺼져 있으면 null).
 */
const BreederListCard = memo(function BreederListCard({
  breeder,
  preload,
}: {
  breeder: Breeder
  preload: boolean
}) {
  const card = toBreederCardModel(breeder)
  return (
    <BreederCard
      level={toActivityLevel(breeder.level)}
      breeder={card}
      preload={preload && Boolean(card.imageUrl)}
    />
  )
})

export { BreederCard, BreederListCard }
