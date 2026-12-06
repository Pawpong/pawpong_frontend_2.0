'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { LoadErrorState } from '@/shared/ui'
import { HomeSkeleton } from '../../_ui/HomeSkeleton'
import { hidesLoadedContent, loadErrorView, transientQueryRecoveryOptions } from '@/shared/api'
import {
  BREEDER_HOME_GONE,
  HOME_LOAD_ERROR_CLASS,
  HOME_LOAD_ERROR_INLINE_CLASS,
  homeLoadErrorProps,
} from '../_lib/homeLoadError'
import { breederQueries } from '@/entities/breeder'
import { HomeTabs, TabsContent } from '../../_ui/HomeTabs'
import { BREEDER_HOME_TABS, CARD_GRID } from '../../_lib/constants'
import { ProfileCard } from '../../_ui/ProfileCard'
import { BreederIntroduction } from '../../_ui/BreederIntroduction'
import { PublicBreederListings } from './PublicBreederListings'
import { PublicBreederReviews } from './PublicBreederReviews'
import { PublicHomePosts } from './PublicHomePosts'
import { PublicHomeProfileSection } from './PublicHomeProfileSection'

interface BreederHomeContentProps {
  userId: string
}

const BreederHomeContent = ({ userId }: BreederHomeContentProps) => {
  const [activeTab, setActiveTab] = useState('listings')
  const profileQuery = useQuery({
    ...breederQueries.publicProfile(userId),
    ...transientQueryRecoveryOptions,
    refetchOnMount: 'always',
    throwOnError: false,
  })
  const profile = profileQuery.data
  // 브리더 홈 — 입양자 조회가 '입양자 아님'으로 끝났거나 서버가 브리더로 찾아 온 경우에만 온다.
  // 브리더 조회까지 없음(400)이면 그때 '찾을 수 없는 홈'이다. 5xx·네트워크는 다시 시도
  const view = profileQuery.isError ? loadErrorView(profileQuery.error, BREEDER_HOME_GONE) : null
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

  const introProps = {
    nickname: profile.nickname,
    description: profile.longDescription,
    photos: profile.representativePhotos,
  }

  return (
    <div className="flex w-full flex-col">
      {view && (
        <LoadErrorState {...errorProps} layout="inline" className={HOME_LOAD_ERROR_INLINE_CLASS} />
      )}
      <PublicHomeProfileSection kind="breeder" profile={profile} />

      <HomeTabs
        tabs={BREEDER_HOME_TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        sidebar={
          <>
            <ProfileCard profile={profile} mode="breeder" layout="sidebar" />
            <BreederIntroduction {...introProps} placement="profile" />
          </>
        }
      >
        <TabsContent value="listings">
          <BreederIntroduction {...introProps} placement="tab" />
          <PublicBreederListings breederId={profile.breederId} gridClassName={CARD_GRID} />
        </TabsContent>

        <TabsContent value="posts">
          <PublicHomePosts userId={userId} />
        </TabsContent>

        <TabsContent value="reviews">
          <PublicBreederReviews breederId={profile.breederId} />
        </TabsContent>
      </HomeTabs>
    </div>
  )
}

export { BreederHomeContent }
