'use client'

import { useAuthStatus } from '@/shared/lib/useAuthStatus'
import { ReportBreederAction } from '@/features/report'
import { ShareButton } from '@/shared/ui'
import type { AdopterPublicProfile, BreederPublicProfile } from '@/shared/types'
import { FavoriteBreederIconButton } from './FavoriteBreederIconButton'
import { homeShareProps } from '../_lib/homeShareProps'

/**
 * 남의 홈 즐겨찾기·공유·신고 — 모바일은 상단 바 오른쪽, 2단(tab+)은 프로필 카드 아바타 줄 오른쪽에 둔다.
 * 즐겨찾기는 공유 옆에 모으고 팔로우·메시지는 프로필 아래에 둔다 (즐겨찾기는 브리더 홈에만).
 * 신고는 분양 상세와 같은 깃발 버튼 — ⋯ 메뉴 안에 신고 하나만 있어 한 번 더 눌러야 했다.
 * 브리더 신고 API 가 입양자 전용이라 입양자·비로그인(누르면 로그인 안내)에게만 보인다.
 */
const PublicProfileActions = ({
  profile,
}: {
  profile: AdopterPublicProfile | BreederPublicProfile
}) => {
  const { isReady, isLoggedIn, userRole } = useAuthStatus()
  const breederId = 'businessLocation' in profile ? profile.breederId : null
  const canReport = breederId !== null && isReady && (!isLoggedIn || userRole === 'adopter')

  return (
    <div className="flex shrink-0 items-center gap-1">
      {'businessLocation' in profile && (
        <FavoriteBreederIconButton
          breederId={profile.breederId}
          isFavorited={profile.isFavorited}
          size="inline"
        />
      )}
      <ShareButton {...homeShareProps(profile)} ariaLabel="프로필 공유하기" />
      {canReport && <ReportBreederAction breederId={breederId} />}
    </div>
  )
}

export { PublicProfileActions }
