import { MemoryCard } from '@/features/playground-tools'
import { createPageMetadata } from '@/shared/lib/metadata'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({
  title: PAGE_TITLE.memoryCard,
  description: '반려동물 사진과 한 문장으로 나만의 포토카드를 만들고 간직하세요.',
  path: '/playground/memory-card',
})
export default function MemoryCardPage() {
  return <MemoryCard />
}
