import { createPageMetadata } from '@/shared/lib/metadata'

import { NotificationsContent } from './_ui/NotificationsContent'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({ title: PAGE_TITLE.notifications, noIndex: true })

const NotificationsPage = () => <NotificationsContent />

export default NotificationsPage
