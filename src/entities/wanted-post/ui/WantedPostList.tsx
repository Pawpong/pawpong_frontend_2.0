import Link from 'next/link'
import { formatRelativeTime } from '@/shared/lib/formatRelativeTime'
import type { WantedPost } from '@/shared/types'
import { toWantedPostLabels } from '../model/wantedPostOptions'
import { WantedPostStatusLabel } from './WantedPostStatusLabel'

/** 분양 희망 글 목록 — 탐색 탭과 내 분양 희망 글이 같이 쓴다 */
export const WantedPostList = ({ posts }: { posts: WantedPost[] }) => (
  <ul className="flex flex-col">
    {posts.map((post) => {
      const labels = toWantedPostLabels(post)
      return (
        // 첫 글은 위 여백 없이 — 목록 위 간격은 쓰는 화면이 정한다
        <li key={post.id} className="group border-b border-neutral-150">
          <Link
            href={`/wanted/${post.id}`}
            className="flex flex-col items-start gap-2 py-4 focus-ring group-first:pt-0"
          >
            <WantedPostStatusLabel status={post.status} />
            <div className="flex w-full flex-col gap-1">
              <p className="text-lg leading-[1.4] font-bold break-words text-neutral-850 tab:text-xl">
                {labels.title}
              </p>
              <p className="text-sm leading-normal text-neutral-700">
                {[labels.petType, labels.region, `시기 ${labels.timing}`].join(' · ')}
              </p>
            </div>
            {post.intro && (
              <p className="line-clamp-2 text-[0.9375rem] leading-relaxed break-words whitespace-pre-wrap text-neutral-850 tab:text-base">
                {post.intro}
              </p>
            )}
            <p className="text-xs leading-normal text-neutral-700">
              {[formatRelativeTime(post.createdAt), `연락 ${post.contactCount}`].join(' · ')}
            </p>
          </Link>
        </li>
      )
    })}
  </ul>
)
