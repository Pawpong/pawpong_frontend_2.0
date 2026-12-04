import { createPageMetadata } from '@/shared/lib/metadata'

import { requireAuth } from '@/features/auth/server'
import { NavigationBar } from '@/shared/ui/NavigationBar'
import { ContentRightsContent } from './_ui/ContentRightsContent'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({ title: PAGE_TITLE.contentRights, noIndex: true })

export default async function ContentRightsPage() {
  await requireAuth('/account/content-rights')
  return (
    <div>
      <NavigationBar title={PAGE_TITLE.contentRights} backHref="/settings" />
      <ContentRightsContent />
    </div>
  )
}
