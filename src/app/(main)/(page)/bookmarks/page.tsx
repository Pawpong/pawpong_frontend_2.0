import { createPageMetadata } from '@/shared/lib/metadata'

import { BookmarksContent } from './_ui/BookmarksContent'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({ title: PAGE_TITLE.bookmarks, noIndex: true })

const BookmarksPage = async ({ searchParams }: { searchParams: Promise<{ tab?: string }> }) => {
  const { tab } = await searchParams
  return <BookmarksContent initialTab={typeof tab === 'string' ? tab : undefined} />
}

export default BookmarksPage
