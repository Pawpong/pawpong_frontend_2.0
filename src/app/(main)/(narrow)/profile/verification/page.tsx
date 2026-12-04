import { createPageMetadata } from '@/shared/lib/metadata'

import { requireRole } from '@/features/auth/server'
import { NavigationBar } from '@/shared/ui'
import { MY_HOME_MANAGE_HREF } from '@/app/(main)/home/_lib/constants'
import { VerificationContent } from './_ui/VerificationContent'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({ title: PAGE_TITLE.verification, noIndex: true })

/** 브리더 인증 서류 관리 — 입양자는 진입할 수 없다 */
const VerificationPage = async () => {
  await requireRole('breeder', '/profile/verification')

  // 바는 불러오는 중·오류 화면에도 같은 자리에 있도록 내용 밖에 둔다
  return (
    <>
      <NavigationBar title={PAGE_TITLE.verification} backHref={MY_HOME_MANAGE_HREF} />
      <VerificationContent />
    </>
  )
}

export default VerificationPage
