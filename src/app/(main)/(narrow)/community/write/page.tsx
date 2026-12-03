import { createPageMetadata } from '@/shared/lib/metadata'

import { CommunityPostEditor } from '@/app/(main)/(page)/community/_ui/CommunityPostEditor'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({ title: PAGE_TITLE.communityWrite, noIndex: true })

const CommunityWritePage = async ({
  searchParams,
}: {
  searchParams: Promise<{
    experience?: string | string[]
    source?: string | string[]
    returnTo?: string | string[]
  }>
}) => {
  const { experience, source, returnTo } = await searchParams
  return (
    <CommunityPostEditor
      initialRecord={typeof experience === 'string' ? experience : undefined}
      photoSource={source === 'memory-card' || source === 'ai-photo' ? source : undefined}
      returnTo={typeof returnTo === 'string' ? returnTo : undefined}
    />
  )
}

export default CommunityWritePage
