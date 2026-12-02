import { createPageMetadata } from '@/shared/lib/metadata'

import { requireRole } from '@/features/auth/server'
import { NavigationBar } from '@/shared/ui'
import { VerificationContent } from './_ui/VerificationContent'

export const metadata = createPageMetadata({ title: '브리더 인증', noIndex: true })

/** 브리더 인증 서류 관리 — 입양자는 진입할 수 없다 */
const VerificationPage = async () => {
  await requireRole('breeder', '/profile/verification')

  // 바는 불러오는 중·오류 화면에도 같은 자리에 있도록 내용 밖에 둔다
  return (
    <>
      <NavigationBar title="인증 서류 관리" backHref="/home?tab=manage" />
      <VerificationContent />
    </>
  )
}

export default VerificationPage
