import { requireRole } from '@/features/auth/server'
import { createPageMetadata } from '@/shared/lib/metadata'
import { WantedPostEdit } from './_ui/WantedPostEdit'

export const metadata = createPageMetadata({ title: '분양 희망 글 수정', noIndex: true })

const WantedPostEditPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  await requireRole('adopter', `/wanted/${id}/edit`)
  return <WantedPostEdit wantedPostId={id} />
}

export default WantedPostEditPage
