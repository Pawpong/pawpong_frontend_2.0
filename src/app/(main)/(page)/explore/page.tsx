import { createPageMetadata } from '@/shared/lib/metadata'

import { Suspense } from 'react'
import { ExploreContent } from './_ui/ExploreContent'
import { ManagedFeatureHighlights } from '../_ui/ManagedFeatureHighlights'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({
  title: PAGE_TITLE.explore,
  description:
    '강아지·고양이·파충류를 품종과 지역별로 찾아보세요. 입양 신청 전에 동물의 정보와 브리더 프로필을 함께 확인할 수 있어요.',
  path: '/explore',
})

// ExploreContent 내부에서 useSearchParams 를 사용하므로 Next.js 의 prerender 단계에서
// Suspense 경계를 요구한다. 없으면 빌드가 CSR bailout 에러로 실패한다.
// 폭·여백은 (page) 레이아웃의 페이지 틀이 정한다. 탭 바는 틀 가장자리까지 넓혀 회색선을 잇는다.
const ExplorePage = () => {
  return (
    <>
      <h1 className="sr-only">{PAGE_TITLE.explore}</h1>
      <Suspense fallback={null}>
        <ManagedFeatureHighlights placement="explore" />
        <ExploreContent />
      </Suspense>
    </>
  )
}

export default ExplorePage
