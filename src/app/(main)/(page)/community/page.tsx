import { createPageMetadata } from '@/shared/lib/metadata'
import { getInitialCommunityExperience } from '@/entities/community/server'

import { CommunityContent } from './_ui/CommunityContent'
import { Suspense } from 'react'
import { PAGE_TITLE, SITE_URL } from '@/shared/config'
import { StructuredData } from '@/shared/ui/StructuredData'

export const metadata = createPageMetadata({
  title: PAGE_TITLE.community,
  description:
    '강아지·고양이·파충류와 함께하는 일상과 사진, 보호자들의 질문과 경험을 포퐁 커뮤니티에서 동물별로 살펴보세요.',
  path: '/community',
})

const CommunityPage = async () => {
  // 카테고리·말머리 줄이 첫 화면부터 보이도록 확장 기능 설정을 서버에서 미리 받는다
  const initialExperience = await getInitialCommunityExperience()
  return (
    <>
      <h1 className="sr-only">{PAGE_TITLE.community}</h1>
      <StructuredData
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          '@id': `${SITE_URL}/community#collection`,
          url: `${SITE_URL}/community`,
          name: PAGE_TITLE.community,
          description: metadata.description,
          inLanguage: 'ko-KR',
          isPartOf: { '@id': `${SITE_URL}/#website` },
        }}
      />
      <Suspense
        fallback={
          <p role="status" className="p-5">
            커뮤니티 탐색을 준비하고 있어요.
          </p>
        }
      >
        <CommunityContent initialExperience={initialExperience} />
      </Suspense>
    </>
  )
}

export default CommunityPage
