import { OutingChecklist } from '@/features/playground-tools'
import { createPageMetadata } from '@/shared/lib/metadata'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({
  title: PAGE_TITLE.outing,
  description: '산책·카페·여행·병원 방문, 우리 아이의 외출 준비물을 함께 챙겨요.',
  path: '/playground/outing',
})
export default function OutingPage() {
  return <OutingChecklist />
}
