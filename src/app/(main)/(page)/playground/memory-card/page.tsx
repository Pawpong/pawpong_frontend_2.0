import { MemoryCard } from '@/features/playground-tools'
import { createPageMetadata } from '@/shared/lib/metadata'

export const metadata = createPageMetadata({
  title: '포토카드 만들기',
  description: '반려동물 사진과 한 문장으로 나만의 포토카드를 만들고 간직하세요.',
  path: '/playground/memory-card',
})
export default function MemoryCardPage() {
  return <MemoryCard />
}
