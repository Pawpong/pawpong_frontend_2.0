'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { RetryButton, RootHeader, buttonVariants, PageShell } from '@/shared/ui'
import { transientQueryRecoveryOptions } from '@/shared/api'
import { profileQueries } from '@/entities/profile'
// 분양 페이지와 동일한 목록 블록 — 위젯으로 공유
import { MyPetPostingList } from '@/widgets/my-pet-postings'
import { toMyProfileCardProps } from '../_lib/toMyProfileCardProps'
import { ProfileCard } from './ProfileCard'
import { BreederIntroduction } from './BreederIntroduction'
import { HomeTabs, TabsContent } from './HomeTabs'
import { MyPostsTab } from './MyPostsTab'
import { HomeSkeleton } from './HomeSkeleton'
import { MyHomeManage } from './MyHomeManage'
import { MyHomeHeaderActions } from './MyHomeHeaderActions'
import {
  MY_HOME_TABS,
  BREEDER_MY_HOME_TABS,
  MY_ACTIVITY_HREF,
  MY_HOME_SIDE_LINKS,
  ADOPTER_MY_HOME_SIDE_LINKS,
  BREEDER_MY_HOME_SIDE_LINKS,
  BREEDER_ADMIN_LINKS,
  MY_HOME_TAB_PANEL,
  MY_HOME_LISTINGS_PANEL,
} from '../_lib/constants'
import { PAGE_TITLE } from '@/shared/config'

const HOME_LISTING_PAGE_SIZE = 16

const MyHomeContent = () => {
  // 마이홈 프로필 카드: /profile/me 로 내 프로필 조회 (role 에 따라 adopter/breeder 분기, 프로필 이미지 포함)
  const profileQuery = useQuery({
    ...profileQueries.me(),
    ...transientQueryRecoveryOptions,
    refetchOnMount: 'always',
    throwOnError: false,
  })
  const myProfile = profileQuery.data
  const isBreeder = myProfile?.role === 'breeder'
  // 활동 단계 기능이 꺼져 있으면 나의 활동 화면이 비므로 링크도 뺀다 — 켜짐 여부는 내 프로필 응답에 함께 온다
  const activityEnabled = !!myProfile?.activity?.enabled
  const withActivity = <T extends { href: string }>(links: T[]) =>
    links.filter((link) => activityEnabled || link.href !== MY_ACTIVITY_HREF)
  // 태블릿 이상 왼쪽 메뉴 아래 링크 — 모바일은 같은 화면을 '관리' 탭이 묶음으로 보여 준다
  const sideLinks = withActivity(
    isBreeder ? BREEDER_MY_HOME_SIDE_LINKS : ADOPTER_MY_HOME_SIDE_LINKS,
  )

  // navbar 는 2단(tab+)에서 숨고 sticky 도 아니라 높이를 잴 이유가 없어졌다.
  // sticky 기준은 GNB 하나뿐이고, 그건 HomeTabs 가 스스로 읽는다.
  const tabs = isBreeder ? BREEDER_MY_HOME_TABS : MY_HOME_TABS
  const defaultTab = isBreeder ? 'listings' : 'posts'
  // 프로필 조회 전에는 역할을 모르므로 선택값을 비워두고, 조회 후 역할별 기본 탭을 사용한다.
  // useState(defaultTab)로 바로 시드하면 최초 adopter 기본값('posts')이 브리더에게도 고정된다.
  // 특정 탭으로 바로 들어오는 링크(?tab=)를 받는다. 없는 탭(예전 ?tab=ai-photos)은 기본 탭으로 연다
  const requestedTab = useSearchParams().get('tab')
  const [selectedTab, setSelectedTab] = useState<string | null>(requestedTab)
  const activeTab = tabs.find((tab) => tab.value === selectedTab)?.value ?? defaultTab
  const profileCardProps = myProfile ? toMyProfileCardProps(myProfile) : null
  // 앱 하단 탭 '마이' 루트 머리 — 앱은 로고 바를 숨기고 이 머리를 쓴다(웹은 로고 바가 맡아 숨긴다).
  // 오른쪽 연필·공유는 프로필 카드의 '프로필 편집 · 내 홈 공유' 버튼 줄을 앱에서 대신한다
  // 화면 대표 제목(h1) — 앱은 이 머리의 제목, 웹은 머리를 숨겨 보이지 않는 제목으로 둔다
  const appHeader = (
    <>
      {/* PC 는 머리(제목 바)가 보이지 않는 제목을 남겨 둔다 */}
      <h1 className="sr-only in-data-app:hidden lap:hidden">{PAGE_TITLE.myHome}</h1>
      <RootHeader
        title={PAGE_TITLE.myHome}
        className="page-shell hidden in-data-app:flex"
        right={profileCardProps && <MyHomeHeaderActions profile={profileCardProps.profile} />}
      />
    </>
  )

  if (!profileCardProps) {
    return (
      <div className="flex w-full flex-col">
        {appHeader}
        {profileQuery.isPending ? (
          <HomeSkeleton />
        ) : (
          <PageShell className="flex min-h-60 items-center justify-center py-10">
            <div role="alert" className="flex flex-col items-center gap-3 text-center">
              <p className="text-sm font-medium text-neutral-700">프로필을 불러오지 못했어요.</p>
              <RetryButton
                onRetry={() => void profileQuery.refetch()}
                isRetrying={profileQuery.isFetching}
              />
            </div>
          </PageShell>
        )}
      </div>
    )
  }

  const introProps = {
    nickname: profileCardProps.profile.nickname,
    description: myProfile?.longDescription,
    photos: myProfile?.representativePhotos,
    editHref: '/profile/edit',
  }

  return (
    <div className="flex w-full flex-col">
      {appHeader}
      {/* 모바일은 로고 바 바로 아래 프로필부터 — '마이홈' 제목 줄과 작성 메뉴(+)는 두지 않는다 */}

      <HomeTabs
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setSelectedTab}
        sidebar={
          <>
            <ProfileCard {...profileCardProps} layout="sidebar" />
            {isBreeder && <BreederIntroduction {...introProps} placement="profile" />}
          </>
        }
        sideLinks={sideLinks}
      >
        {/* 분양 목록 탭 (브리더만) — 시안 3170-790275: 라벨+필터 -> 카드 그리드.
            standalone /adoption/my-listings 페이지는 이 탭과 완전히 중복이라 제거했다 —
            분양 페이지 진입점은 전부 이 탭(/home)으로 온다 */}
        {isBreeder && (
          <TabsContent value="listings">
            <BreederIntroduction {...introProps} placement="tab" />

            {/* 새 분양글 작성은 '분양 목록 n건' 제목 줄의 + 가 맡는다 (모든 화면 폭) */}
            <PageShell className={MY_HOME_LISTINGS_PANEL}>
              <MyPetPostingList
                pageSize={HOME_LISTING_PAGE_SIZE}
                showTotalCount
                create={{ href: '/adoption/create', label: '새 분양글 등록' }}
                emptyAction={
                  <Link href="/adoption/create" className={buttonVariants({ size: 'md' })}>
                    첫 분양글 작성하기
                  </Link>
                }
              />
            </PageShell>
          </TabsContent>
        )}

        {/* 내가 쓴 글 — 입양자 공개 홈과 같은 1열 피드 카드 */}
        <TabsContent value="posts">
          {/* 작성한 글 / 댓글 단 글 / 좋아요한 글 / 저장한 글 칩 전환 — 내 글 조회는 profile 로드 후 활성화.
              분양 목록 탭과 같은 여백이라 제목 줄이 탭을 바꿔도 같은 자리에 온다 */}
          <PageShell className={MY_HOME_TAB_PANEL}>
            <MyPostsTab enabled={!!myProfile} />
          </PageShell>
        </TabsContent>

        {/* 관리 (모바일 탭) — 설정 화면과 같은 묶음 목록 */}
        <TabsContent value="manage">
          <MyHomeManage
            adminLinks={isBreeder ? BREEDER_ADMIN_LINKS : []}
            accountLinks={withActivity(isBreeder ? MY_HOME_SIDE_LINKS : ADOPTER_MY_HOME_SIDE_LINKS)}
          />
        </TabsContent>
      </HomeTabs>
    </div>
  )
}

export { MyHomeContent }
