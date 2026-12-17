import type { CommunityPostDetail } from '@/shared/types'

/** 제목 없는 짧은 글은 첫 문장을 공유 카드와 화면 낭독기에서 같은 이름으로 읽는다. */
export const communityPostHeadline = (post: Pick<CommunityPostDetail, 'title' | 'body'>) => {
  const title = post.title?.trim()
  if (title) return title
  const firstLine = post.body.trim().split(/\r?\n/, 1)[0].replace(/\s+/g, ' ')
  return Array.from(firstLine).slice(0, 50).join('') || '커뮤니티 게시글'
}
