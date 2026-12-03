import { createPageMetadata } from '@/shared/lib/metadata'

import { requireAuth } from '@/features/auth/server'
import { SettingsContent } from './_ui/SettingsContent'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({ title: PAGE_TITLE.settings, noIndex: true })

const SettingsPage = async () => {
  const userRole = await requireAuth('/settings')

  return <SettingsContent userRole={userRole} />
}

export default SettingsPage
