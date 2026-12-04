import { createPageMetadata } from '@/shared/lib/metadata'

import { ContestEntryContent } from './_ui/ContestEntryContent'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({
  title: PAGE_TITLE.hallOfFameParticipate,
  noIndex: true,
})

const ContestEntryPage = () => {
  return <ContestEntryContent />
}

export default ContestEntryPage
