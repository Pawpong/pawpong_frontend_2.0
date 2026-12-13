import { requireRole } from '@/features/auth/server'
import { WantedPostForm } from '@/features/wanted-post'
import { createPageMetadata } from '@/shared/lib/metadata'

export const metadata = createPageMetadata({ title: '분양 희망 글 쓰기', noIndex: true })

/** 분양 희망 글은 입양자만 쓴다 — 비로그인은 로그인 후 돌아온다 */
const WantedPostWritePage = async () => {
  await requireRole('adopter', '/wanted/write')
  return <WantedPostForm />
}

export default WantedPostWritePage
