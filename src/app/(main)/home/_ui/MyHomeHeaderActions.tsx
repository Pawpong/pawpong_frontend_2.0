'use client'

import Link from 'next/link'
import { PixelPencilIcon } from '@/shared/assets'
import { ShareButton, iconButtonVariants } from '@/shared/ui'
import type { AdopterPublicProfile, BreederPublicProfile } from '@/shared/types'
import { homeShareProps } from '../_lib/homeShareProps'

/**
 * 앱 '마이' 헤더 오른쪽 — 프로필 편집(연필)·내 홈 공유 아이콘.
 * 앱은 프로필 카드 아래 '프로필 편집 · 내 홈 공유' 버튼 줄을 숨기고 이 아이콘이 대신한다 (웹은 버튼 줄).
 */
const MyHomeHeaderActions = ({
  profile,
}: {
  profile: AdopterPublicProfile | BreederPublicProfile
}) => (
  <div className="-mr-1 flex items-center gap-1">
    <Link
      href="/profile/edit"
      aria-label="프로필 편집"
      className={iconButtonVariants({ tone: 'brand' })}
    >
      <PixelPencilIcon aria-hidden className="size-6" />
    </Link>
    <ShareButton {...homeShareProps(profile)} ariaLabel="내 홈 공유" />
  </div>
)

export { MyHomeHeaderActions }
