'use client'

import { useState } from 'react'
import { useAuthStatus } from '@/shared/lib/useAuthStatus'
import { useReportBreederFlow } from '@/features/report'
import { MoreVertIcon } from '@/shared/assets'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  IconButton,
  ShareModal,
} from '@/shared/ui'
import type { AdopterPublicProfile, BreederPublicProfile } from '@/shared/types'
import { useFavoriteBreederToggle } from './FavoriteBreederIconButton'
import { homeShareProps } from '../_lib/homeShareProps'

const DANGER_ITEM = 'text-error-500 focus:text-error-600'

/**
 * 남의 홈 ⋮ 메뉴 — 즐겨찾기(브리더 홈)·공유·신고를 한곳에 모은다.
 * 모바일은 상단 바 오른쪽, 2단(tab+)은 프로필 카드 아바타 줄 오른쪽에 둔다.
 * 아이콘 셋을 나란히 두면 아바타 옆에 떠 보이고 신고 아이콘은 뜻이 잘 읽히지 않아 메뉴로 모았다 (게시글 ⋮ 메뉴와 같은 방식).
 * 신고는 브리더 신고 API 가 입양자 전용이라 브리더 홈에서 입양자·비로그인(누르면 로그인 안내)에게만 보인다.
 */
const PublicProfileActions = ({
  profile,
}: {
  profile: AdopterPublicProfile | BreederPublicProfile
}) => {
  const { isReady, isLoggedIn, userRole } = useAuthStatus()
  const [shareOpen, setShareOpen] = useState(false)
  const breeder = 'businessLocation' in profile ? profile : null
  const breederId = breeder?.breederId ?? ''
  const canReport = breeder !== null && isReady && (!isLoggedIn || userRole === 'adopter')
  const favorite = useFavoriteBreederToggle(breederId, breeder?.isFavorited ?? false)
  const report = useReportBreederFlow(breederId)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton size="touch" tone="brand" edge="end" aria-label="더보기">
            <MoreVertIcon className="size-6" />
          </IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {breeder && (
            <DropdownMenuItem onSelect={favorite.toggle} disabled={favorite.isPending}>
              {breeder.isFavorited ? '즐겨찾기 해제' : '즐겨찾기'}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => setShareOpen(true)}>공유하기</DropdownMenuItem>
          {canReport && (
            <DropdownMenuItem onSelect={report.request} className={DANGER_ITEM}>
              신고하기
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ShareModal open={shareOpen} onOpenChange={setShareOpen} {...homeShareProps(profile)} />
      {breeder && favorite.loginPrompt}
      {canReport && report.dialogs}
    </>
  )
}

export { PublicProfileActions }
