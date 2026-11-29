'use client'

import { memo } from 'react'
import { AdoptionGridCard } from '@/entities/adoption'
import type { AdoptionListingCard } from '@/shared/types'
import { useToggleAdoptionFavorite } from '../api/adoption.mutations'

interface FavoriteAdoptionGridCardProps {
  listing: AdoptionListingCard
  preload?: boolean
}

/**
 * 탐색·저장목록·홈 공용 분양 카드에 관심(좋아요) mutation 을 연결한 features 레이어 래퍼 (Figma 797-93446).
 * (entities → features 역방향 import 금지이므로 연결은 이 래퍼에서 수행)
 * 무한 스크롤에서 새 페이지가 붙어도 기존 카드를 다시 그리지 않게 memo — listing 은 mapAdoptionCard 가 같은 원본이면 같은 객체를 준다.
 */
const FavoriteAdoptionGridCard = memo(function FavoriteAdoptionGridCard({
  listing,
  preload,
}: FavoriteAdoptionGridCardProps) {
  const { isFavorite, toggleFavorite } = useToggleAdoptionFavorite(
    listing.listingId,
    listing.isFavorited,
  )

  return (
    <AdoptionGridCard
      listing={listing}
      preload={preload}
      isFavorite={isFavorite}
      onToggle={toggleFavorite}
    />
  )
})

export { FavoriteAdoptionGridCard }
