import { createPageMetadata } from '@/shared/lib/metadata'

import { ProfileEditContent } from './_ui/ProfileEditContent'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({ title: PAGE_TITLE.profileEdit, noIndex: true })

const ProfileEditPage = () => <ProfileEditContent />

export default ProfileEditPage
