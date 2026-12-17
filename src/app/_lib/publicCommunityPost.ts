import 'server-only'
import { cache } from 'react'
import { headers } from 'next/headers'
import {
  communityPostHeadline,
  isCommunityPostHeld,
  mapCommunityPostDetail,
  type RawCommunityPostDetail,
} from '@/entities/community/server'
import { SITE_URL } from '@/shared/config/site'
import type { CommunityPostDetail } from '@/shared/types'

/** 요청마다 익명으로 한 번 조회한다. 앱의 콘텐츠 공개 범위도 그대로 적용한다. */
export const getPublicCommunityPost = cache(
  async (postId: string): Promise<CommunityPostDetail | null> => {
    const origin = process.env.NEXT_PUBLIC_API_BASE_URL
    if (!origin || !/^[a-f\d]{24}$/i.test(postId)) return null
    const native = /PawpongApp\//.test((await headers()).get('user-agent') ?? '')
    try {
      const response = await fetch(
        `${origin.replace(/\/+$/, '')}/api/v2/community/posts/${postId}`,
        {
          credentials: 'omit',
          cache: 'no-store',
          signal: AbortSignal.timeout(3000),
          ...(native ? { headers: { 'User-Agent': 'PawpongApp/iOS' } } : {}),
        },
      )
      if (!response.ok) return null
      const body = (await response.json()) as { success?: boolean; data?: RawCommunityPostDetail }
      const post = body.data
      if (
        body.success !== true ||
        !post ||
        post.postId !== postId.toLowerCase() ||
        post.visibility !== 'public' ||
        post.status !== 'published' ||
        typeof post.body !== 'string' ||
        (post.title != null && typeof post.title !== 'string')
      )
        return null
      const detail = mapCommunityPostDetail(post)
      return isCommunityPostHeld(detail) ? null : detail
    } catch {
      return null
    }
  },
)

/** 공개 글에 표시된 값만 골라 담는다. 댓글, 내부 식별자, 보호된 사진 주소는 담지 않는다. */
export function communityPostData(post: CommunityPostDetail) {
  if (
    post.visibility !== 'public' ||
    post.status !== 'published' ||
    isCommunityPostHeld(post) ||
    !post.authorNickname?.trim() ||
    !post.body.trim() ||
    !Number.isFinite(Date.parse(post.createdAt))
  )
    return null

  const url = `${SITE_URL}/community/post/${post.postId}`
  const headline = communityPostHeadline(post)
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'DiscussionForumPosting',
        '@id': `${url}#post`,
        url,
        mainEntityOfPage: url,
        isPartOf: { '@id': `${SITE_URL}/community#collection` },
        inLanguage: 'ko-KR',
        headline,
        text: post.body.trim(),
        datePublished: post.createdAt,
        author: { '@type': 'Person', name: post.authorNickname.trim() },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '커뮤니티', item: `${SITE_URL}/community` },
          { '@type': 'ListItem', position: 2, name: headline, item: url },
        ],
      },
    ],
  }
}
