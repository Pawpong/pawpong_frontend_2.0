import { createPageMetadata } from '@/shared/lib/metadata'

import { isCarePlaceKind } from '@/entities/care-place'
import { CareMapContent } from '@/features/care-map'
import { NavigationBar } from '@/shared/ui'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({
  title: PAGE_TITLE.careMap,
  description:
    '전국 동물병원과 유기동물 보호센터, 반려동물과 함께 갈 카페·여행지·숙소를 찾아보세요. 공식 등록 정보부터 전화, 길찾기까지 함께해요.',
  path: '/care-map',
})

export default async function CareMapPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>
}) {
  const { kind } = await searchParams
  const initialKind = isCarePlaceKind(kind) ? kind : 'hospital'
  return (
    <>
      <NavigationBar title={PAGE_TITLE.careMap} backHref="/" />
      <CareMapContent key={initialKind} initialKind={initialKind} />
    </>
  )
}
