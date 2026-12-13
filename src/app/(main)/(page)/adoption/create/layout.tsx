import { createPageMetadata } from '@/shared/lib/metadata'

import { requireRole } from '@/features/auth/server'
import { PAGE_THEME_COLOR, PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({ title: PAGE_TITLE.adoptionCreate, noIndex: true })
export const viewport = { themeColor: PAGE_THEME_COLOR.cream }

/** 분양글 작성은 승인된 브리더만 접근할 수 있다. */
const AdoptionCreateLayout = async ({ children }: { children: React.ReactNode }) => {
  await requireRole('breeder', '/adoption/create')
  return children
}

export default AdoptionCreateLayout
