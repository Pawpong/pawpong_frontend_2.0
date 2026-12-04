import { createPageMetadata } from '@/shared/lib/metadata'

import { NavigationBar } from '@/shared/ui'
import { AiFilterContent } from './_ui/AiFilterContent'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({
  title: PAGE_TITLE.aiFilter,
  description:
    '우리 아이 사진 한 장으로 도트 그림·스티커·수채화까지. 포퐁 AI 필터로 만들어 보세요.',
  path: '/ai-filter',
})

const AiFilterPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ purpose?: string; sourceJobId?: string }>
}) => {
  const params = await searchParams
  const gameCharacter = params.purpose === 'pet-sprite-v1'
  return (
    <>
      <NavigationBar title={PAGE_TITLE.aiFilter} backHref="/playground" />
      <AiFilterContent
        gameCharacter={gameCharacter}
        sourceJobId={
          gameCharacter &&
          typeof params.sourceJobId === 'string' &&
          /^[a-f\d]{24}$/i.test(params.sourceJobId)
            ? params.sourceJobId
            : undefined
        }
      />
    </>
  )
}

export default AiFilterPage
