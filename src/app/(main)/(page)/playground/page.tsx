import { createPageMetadata } from '@/shared/lib/metadata'

import { NavigationBar } from '@/shared/ui'
import { PlaygroundContent } from './_ui/PlaygroundContent'
import { ManagedFeatureHighlights } from '../_ui/ManagedFeatureHighlights'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({
  title: PAGE_TITLE.playground,
  description: '우리 아이의 포토카드를 만들고, 외출을 준비하고, 함께한 하루를 이야기로 남겨보세요.',
  path: '/playground',
})

export default function PlaygroundPage() {
  return (
    <>
      <NavigationBar title={PAGE_TITLE.playground} backHref="/" />
      <PlaygroundContent />
      <ManagedFeatureHighlights placement="playground" />
    </>
  )
}
