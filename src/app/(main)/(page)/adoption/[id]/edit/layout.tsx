import { createPageMetadata } from '@/shared/lib/metadata'
import { PAGE_THEME_COLOR, PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({ title: PAGE_TITLE.adoptionEdit, noIndex: true })
export const viewport = { themeColor: PAGE_THEME_COLOR.cream }

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
