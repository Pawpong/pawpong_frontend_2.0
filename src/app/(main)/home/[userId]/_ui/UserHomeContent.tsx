'use client'

import { useQuery } from '@tanstack/react-query'
import { LoadErrorState } from '@/shared/ui'
import { HomeSkeleton } from '../../_ui/HomeSkeleton'
import { hidesLoadedContent, loadErrorView, transientQueryRecoveryOptions } from '@/shared/api'
import {
  ADOPTER_HOME_GONE,
  HOME_LOAD_ERROR_CLASS,
  HOME_LOAD_ERROR_INLINE_CLASS,
  homeLoadErrorProps,
} from '../_lib/homeLoadError'
import { useGnbHeight } from '@/shared/lib/useGnbHeight'
import { adopterQueries } from '@/entities/adopter'
import { HomeColumns } from '../../_ui/HomeColumns'
import { ProfileCard } from '../../_ui/ProfileCard'
import { PublicHomePosts } from './PublicHomePosts'
import { PublicHomeProfileSection } from './PublicHomeProfileSection'

interface UserHomeContentProps {
  userId: string
}

const UserHomeContent = ({ userId }: UserHomeContentProps) => {
  const gnbH = useGnbHeight()
  const profileQuery = useQuery({
    ...adopterQueries.publicProfile(userId),
    ...transientQueryRecoveryOptions,
    refetchOnMount: false,
    throwOnError: false,
  })
  const profile = profileQuery.data
  // 이미 입양자로 확인된 홈 — 이 프로필의 응답으로만 결정한다(브리더로 넘기지 않는다).
  // 없어졌으면(404) 보이던 홈을 내리고, 일시 실패면 보이던 홈 위에 작게 알린다
  const view = profileQuery.isError ? loadErrorView(profileQuery.error, ADOPTER_HOME_GONE) : null
  const errorProps = homeLoadErrorProps(
    userId,
    view ?? 'failed',
    () => void profileQuery.refetch(),
    profileQuery.isFetching,
  )
  if (!profile || hidesLoadedContent(view)) {
    if (!profileQuery.isError) return <HomeSkeleton />
    return <LoadErrorState {...errorProps} className={HOME_LOAD_ERROR_CLASS} />
  }

  return (
    <div className="flex w-full flex-col">
      {view && (
        <LoadErrorState {...errorProps} layout="inline" className={HOME_LOAD_ERROR_INLINE_CLASS} />
      )}
      <PublicHomeProfileSection kind="adopter" profile={profile} />

      {/* 손으로 복제하던 2단 골격 → HomeColumns 공유 (pc: 프리픽스라 tab 구간이 빠져 있었다) */}
      <HomeColumns
        stickyTop={gnbH}
        sidebar={<ProfileCard profile={profile} mode="other" layout="sidebar" />}
      >
        {/* 입양자 홈은 탭 없이 피드 하나 — 후기·함께하는 아이는 공개 API 가 없어 두지 않는다 */}
        <PublicHomePosts userId={userId} heading />
      </HomeColumns>
    </div>
  )
}

export { UserHomeContent }
