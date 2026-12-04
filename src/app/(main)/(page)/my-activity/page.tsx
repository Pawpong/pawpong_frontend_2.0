import { createPageMetadata } from '@/shared/lib/metadata'
import { requireAuth } from '@/features/auth/server'
import { MyActivityContent } from './_ui/MyActivityContent'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({ title: PAGE_TITLE.myActivity, noIndex: true })

const MyActivityPage = async () => {
  // 비로그인이면 빈 화면 대신 바로 로그인으로 보낸다 (마이홈과 같은 방식)
  await requireAuth('/my-activity')
  return <MyActivityContent />
}

export default MyActivityPage
