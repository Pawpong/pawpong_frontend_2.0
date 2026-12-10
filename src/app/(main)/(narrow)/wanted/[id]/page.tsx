import { wantedPostQueries } from '@/entities/wanted-post'
import { getWantedPostMetadata } from '@/app/_lib/contentMetadata'
import { ServerPrefetch } from '@/app/_lib/ServerPrefetch'
import { WantedPostDetail } from './_ui/WantedPostDetail'

interface WantedPostPageProps {
  params: Promise<{ id: string }>
}

export const generateMetadata = async ({ params }: WantedPostPageProps) =>
  getWantedPostMetadata((await params).id)

const WantedPostPage = async ({ params }: WantedPostPageProps) => {
  const { id } = await params
  return (
    <ServerPrefetch queries={[wantedPostQueries.detail(id)]}>
      <WantedPostDetail wantedPostId={id} />
    </ServerPrefetch>
  )
}

export default WantedPostPage
