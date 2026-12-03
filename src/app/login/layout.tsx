import { createPageMetadata } from '@/shared/lib/metadata'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({ title: PAGE_TITLE.login, noIndex: true })

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
