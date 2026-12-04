import type { CommunityPostDetail } from '@/shared/types'
import { NavigationBar } from '@/shared/ui'
import { PostDetailPanel } from '../../../_ui/PostDetailPanel'
import { PAGE_TITLE } from '@/shared/config'

interface PostDetailContentProps {
  postId: string
  publicPost?: CommunityPostDetail
}

/** 공유 링크와 새로고침으로 여는 상세 페이지. 문서 전체가 자연스럽게 스크롤된다. */
const PostDetailContent = ({ postId, publicPost }: PostDetailContentProps) => (
  <div>
    <NavigationBar title={PAGE_TITLE.communityPost} titleAs="span" backHref="/community" />
    <PostDetailPanel postId={postId} publicPost={publicPost} layout="page" />
  </div>
)

export { PostDetailContent }
