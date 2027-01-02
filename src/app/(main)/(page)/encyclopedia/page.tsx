import { createPageMetadata } from '@/shared/lib/metadata'
import { EncyclopediaBook } from './_ui/EncyclopediaBook'

export const metadata = createPageMetadata({
  title: '멍냥보감',
  description: '한 장씩 펼쳐 보는 반려생활 백과사전.',
  path: '/encyclopedia',
  noIndex: true,
})

const EncyclopediaPage = () => <EncyclopediaBook />

export default EncyclopediaPage
