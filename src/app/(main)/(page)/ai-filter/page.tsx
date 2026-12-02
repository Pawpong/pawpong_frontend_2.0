import { createPageMetadata } from '@/shared/lib/metadata'

import { NavigationBar } from '@/shared/ui'
import { AiFilterContent } from './_ui/AiFilterContent'

export const metadata = createPageMetadata({
  title: 'AI 프로필 · 도트 사진',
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
      <NavigationBar title="AI 사진" backHref="/playground" />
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
