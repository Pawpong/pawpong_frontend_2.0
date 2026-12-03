import { OutingDiscovery } from '@/features/playground-tools'
import { createPageMetadata } from '@/shared/lib/metadata'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({
  title: PAGE_TITLE.walkCard,
  description: '동네에서도 집에서도, 오늘의 분위기에 맞는 놀이 카드를 한 장 뽑아요.',
  path: '/playground/walk-card',
})
export default function WalkCardPage() {
  return <OutingDiscovery />
}
