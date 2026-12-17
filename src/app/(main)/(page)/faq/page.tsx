import { createPageMetadata } from '@/shared/lib/metadata'
import { getInitialAdopterFaqs } from '@/entities/home/server'
import { StructuredData } from '@/shared/ui/StructuredData'
import { NavigationBar } from '@/shared/ui'
import { FaqContent } from './_ui/FaqContent'
import { PAGE_TITLE, SITE_URL } from '@/shared/config'

export const metadata = createPageMetadata({
  title: PAGE_TITLE.faq,
  description:
    '브리더는 어떻게 검증하나요? 입양비는 왜 다른가요? 포퐁의 입양 절차와 브리더 입점 심사에 관한 질문과 답변을 확인하세요.',
  path: '/faq',
})

const FaqPage = async () => {
  const faqs = await getInitialAdopterFaqs()
  return (
    <>
      <NavigationBar title={PAGE_TITLE.faq} titleAs="span" backHref="/" />
      <FaqContent initial={faqs} />
      {faqs && (
        <StructuredData
          data={{
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            url: `${SITE_URL}/faq`,
            name: PAGE_TITLE.faq,
            inLanguage: 'ko-KR',
            isPartOf: { '@id': `${SITE_URL}/#website` },
            mainEntity: faqs.map(({ question, answer }) => ({
              '@type': 'Question',
              name: question,
              acceptedAnswer: { '@type': 'Answer', text: answer },
            })),
          }}
        />
      )}
    </>
  )
}

export default FaqPage
