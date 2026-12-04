import { createPageMetadata } from '@/shared/lib/metadata'

import { NavigationBar } from '@/shared/ui'
import { FaqContent } from './_ui/FaqContent'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({
  title: PAGE_TITLE.faq,
  description: '포퐁 이용 중 궁금한 점과 자주 묻는 질문을 확인하세요.',
  path: '/faq',
})

const FaqPage = () => (
  <>
    <NavigationBar title={PAGE_TITLE.faq} titleAs="h1" backHref="/" />
    <FaqContent />
  </>
)

export default FaqPage
