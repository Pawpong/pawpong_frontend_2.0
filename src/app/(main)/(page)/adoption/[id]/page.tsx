import { Suspense } from 'react'
import { adoptionQueries } from '@/entities/adoption'
import { getAdoptionMetadata } from '@/app/_lib/contentMetadata'
import { ServerPrefetch } from '@/app/_lib/ServerPrefetch'
import { AdoptionDetailBackBar } from './_ui/AdoptionDetailBackBar'
import { AdoptionDetailPageClient } from './_ui/AdoptionDetailPageClient'
import { AdoptionDetailSkeleton } from './_ui/AdoptionDetailSkeleton'

interface AdoptionDetailPageProps {
  params: Promise<{ id: string }>
}

export const generateMetadata = async ({ params }: AdoptionDetailPageProps) =>
  getAdoptionMetadata((await params).id)

// 분양글 본문은 서버에서 받아 HTML 에 바로 싣는다. 받는 동안은 본문 자리에만 스켈레톤을 먼저 보낸다.
// 뒤로가기 바는 그 경계 밖에 둬 불러오는 중·오류에도 늘 눌린다 — 라우트 loading.tsx 를 두지 않는 이유다
// (loading.tsx 는 바까지 감싸고, 하위 신청·수정 화면에도 걸린다)
const AdoptionDetailPage = async ({ params }: AdoptionDetailPageProps) => {
  const { id } = await params
  return (
    <>
      <AdoptionDetailBackBar />
      <Suspense fallback={<AdoptionDetailSkeleton />}>
        <ServerPrefetch queries={[adoptionQueries.detail(id)]}>
          <AdoptionDetailPageClient />
        </ServerPrefetch>
      </Suspense>
    </>
  )
}

export default AdoptionDetailPage
