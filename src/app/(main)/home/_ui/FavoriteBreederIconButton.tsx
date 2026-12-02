'use client'

import { useRef, type MouseEvent } from 'react'
import { ProfileStarIcon } from '@/shared/assets'
import { useAddFavorite, useRemoveFavorite } from '@/features/adopter'
import { IconButton } from '@/shared/ui'

interface FavoriteBreederIconButtonProps {
  breederId: string
  isFavorited: boolean
  size?: 'inline' | 'profile' | 'card'
}

// 별 주변은 투명하게 유지하면서 누를 수 있는 영역은 최소 44px를 확보한다.
// inline 은 프로필 아바타 줄 끝의 테두리 없는 별 — 이름 줄 글자 크기에 맞춰 작게 둔다.
const VARIANT = {
  inline: { tone: 'favorite', size: 'touch', icon: 'size-6' },
  profile: { tone: 'favorite', size: 'lg', icon: 'size-7.5' },
  card: { tone: 'favorite', size: 'touch', icon: 'size-7.5' },
} as const

/** 즐겨찾기 켜고 끄기 — 별 버튼과 브리더 홈 ⋮ 메뉴가 같이 쓴다. 처리 중에는 중복 요청을 막는다. */
const useFavoriteBreederToggle = (breederId: string, isFavorited: boolean) => {
  const addFavorite = useAddFavorite()
  const removeFavorite = useRemoveFavorite()
  const requestPending = useRef(false)
  const isPending = addFavorite.isPending || removeFavorite.isPending

  const toggle = () => {
    if (isPending || requestPending.current) return
    requestPending.current = true
    const mutation = isFavorited ? removeFavorite : addFavorite
    // 화면을 떠나 mutation observer가 해제돼도 요청 잠금은 반드시 해제한다.
    void mutation
      .mutateAsync(breederId)
      .catch(() => undefined)
      .finally(() => {
        requestPending.current = false
      })
  }

  return { toggle, isPending }
}

/** 브리더 즐겨찾기 — 빈 윤곽선 별을 누르면 별 안쪽만 노랗게 채워진다. */
const FavoriteBreederIconButton = ({
  breederId,
  isFavorited,
  size = 'profile',
}: FavoriteBreederIconButtonProps) => {
  const { toggle, isPending } = useFavoriteBreederToggle(breederId, isFavorited)
  const label = isPending
    ? isFavorited
      ? '즐겨찾기 해제 중'
      : '즐겨찾기 등록 중'
    : isFavorited
      ? '즐겨찾기 해제'
      : '즐겨찾기 등록'

  // 카드의 상세 이동과 분리하고, 처리 중에는 키보드 포커스를 유지한다.
  const handleClick = (event: MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    toggle()
  }

  const variant = VARIANT[size]
  return (
    <IconButton
      tone={variant.tone}
      size={variant.size}
      onClick={handleClick}
      aria-label={label}
      aria-pressed={isFavorited}
      aria-disabled={isPending}
      aria-busy={isPending}
    >
      <ProfileStarIcon filled={isFavorited} className={variant.icon} />
    </IconButton>
  )
}

export { FavoriteBreederIconButton, useFavoriteBreederToggle }
