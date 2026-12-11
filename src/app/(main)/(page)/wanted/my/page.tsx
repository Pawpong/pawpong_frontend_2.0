import { requireRole } from '@/features/auth/server'
import { createPageMetadata } from '@/shared/lib/metadata'
import { MyWantedPosts } from './_ui/MyWantedPosts'

export const metadata = createPageMetadata({ title: '내 분양 희망 글', noIndex: true })

const MyWantedPostsPage = async () => {
  await requireRole('adopter', '/wanted/my')
  return <MyWantedPosts />
}

export default MyWantedPostsPage
