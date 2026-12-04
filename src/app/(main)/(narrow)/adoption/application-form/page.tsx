import { createPageMetadata } from '@/shared/lib/metadata'

import { requireRole } from '@/features/auth/server'
import { NavigationBar } from '@/shared/ui'
import { MY_HOME_MANAGE_HREF } from '@/app/(main)/home/_lib/constants'
import { ApplicationFormContent } from './_ui/ApplicationFormContent'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({ title: PAGE_TITLE.applicationForm, noIndex: true })

/** 브리더 신청서 커스텀 질문 관리 — 입양자는 진입할 수 없다 */
const ApplicationFormPage = async () => {
  await requireRole('breeder', '/adoption/application-form')

  // 바는 불러오는 중·오류 화면에도 같은 자리에 있도록 내용 밖에 둔다
  return (
    <>
      <NavigationBar title={PAGE_TITLE.applicationForm} backHref={MY_HOME_MANAGE_HREF} />
      <ApplicationFormContent />
    </>
  )
}

export default ApplicationFormPage
