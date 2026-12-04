import { createPageMetadata } from '@/shared/lib/metadata'

import { Suspense } from 'react'
import { requireAuth } from '@/features/auth/server'
import { MyHomeContent } from './_ui/MyHomeContent'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({ title: PAGE_TITLE.myHome, noIndex: true })

interface MyHomePageProps {
  searchParams: Promise<{ tab?: string | string[] }>
}

// MyHomeContent 가 ?tab= 을 읽으므로(useSearchParams) Suspense 경계가 필요하다
const MyHomePage = async ({ searchParams }: MyHomePageProps) => {
  const { tab } = await searchParams
  const selectedTab = Array.isArray(tab) ? tab[0] : tab
  // 비로그인이면 프로필 조회 실패 화면을 거치지 않고 바로 로그인으로 보낸다 (채팅과 같은 방식)
  await requireAuth(selectedTab ? `/home?tab=${encodeURIComponent(selectedTab)}` : '/home')

  return (
    // 앱 '마이' 머리(RootHeader)는 프로필이 있어야 편집·공유 아이콘을 달 수 있어 MyHomeContent 가 그린다
    <Suspense>
      <MyHomeContent />
    </Suspense>
  )
}

export default MyHomePage
