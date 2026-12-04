import { createPageMetadata } from '@/shared/lib/metadata'

import { TermsArticle } from '../_ui/TermsArticle'
import { TERMS_OF_SERVICE_INTRO, TERMS_OF_SERVICE_SECTIONS } from './_lib/constants'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({
  title: PAGE_TITLE.termsOfService,
  description: '포퐁 서비스 이용약관을 확인하세요.',
  path: '/terms-of-service',
})

const TermsOfServicePage = () => (
  <TermsArticle
    title={PAGE_TITLE.termsOfService}
    intro={TERMS_OF_SERVICE_INTRO}
    sections={TERMS_OF_SERVICE_SECTIONS}
  />
)

export default TermsOfServicePage
