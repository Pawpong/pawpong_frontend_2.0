import Link from 'next/link'
import { cn } from '@/shared/lib/cn'
import { formatRelativeTime } from '@/shared/lib/formatRelativeTime'
import type { WantedPost } from '@/shared/types'
import { toWantedPostLabels } from '../model/wantedPostOptions'
import { WantedPostStatusLabel } from './WantedPostStatusLabel'

const LAYOUT = {
  // 탐색·내 글 — 줄 목록. 첫 글은 위 여백 없이 (목록 위 간격은 쓰는 화면이 정한다)
  list: {
    item: 'group border-b border-neutral-150',
    link: 'py-4 group-first:pt-0',
  },
  // 홈 — 카드. 글이 하나뿐이면 옆에 올 카드가 없으니 폭을 다 쓴다
  cards: {
    item: 'w-[85%] min-w-0 shrink-0 snap-start only:w-full tab:w-auto',
    link: 'h-full rounded-xl border border-neutral-150 p-4 hover:border-primary-300',
  },
} as const

/** 분양 희망 글 목록 — 홈에서는 카드로, 탐색과 내 글에서는 목록으로 보여준다 */
export const WantedPostList = ({
  posts,
  layout = 'list',
}: {
  posts: WantedPost[]
  layout?: keyof typeof LAYOUT
}) => {
  const items = posts.map((post) => {
    const labels = toWantedPostLabels(post)
    return (
      <li key={post.id} className={LAYOUT[layout].item}>
        <Link
          href={`/wanted/${post.id}`}
          className={cn('flex flex-col items-start gap-2 focus-ring', LAYOUT[layout].link)}
        >
          <WantedPostStatusLabel status={post.status} />
          <div className="flex w-full flex-col gap-1">
            <p className="text-base leading-[1.4] font-bold break-words text-neutral-850 tab:text-xl">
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
  })

  // 홈 카드는 폰에서 옆으로 밀어 보고(다음 카드가 살짝 보인다) 태블릿부터 세 칸
  return layout === 'cards' ? (
    <ul className="flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto overscroll-x-contain tab:grid tab:grid-cols-3 tab:gap-4 tab:overflow-visible">
      {items}
    </ul>
  ) : (
    <ul className="flex flex-col">{items}</ul>
  )
}
