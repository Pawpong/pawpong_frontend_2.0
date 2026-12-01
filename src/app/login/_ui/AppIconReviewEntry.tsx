'use client'

import { useRef } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'

const TAPS_TO_OPEN = 5
const TAP_GAP_MS = 1000

/**
 * 앱 아이콘 — 이어서 다섯 번 누르면 앱 심사용 로그인으로 간다. 일반 회원에게는 쓸모없는 길이라 링크로 두지 않는다.
 * 누르는 방법은 스토어 심사 노트에 적어 둔다. 바꾸면 App Store Connect·Play Console 의 안내도 함께 고친다.
 */
const AppIconReviewEntry = ({ reviewHref }: { reviewHref: string }) => {
  const router = useRouter()
  const taps = useRef({ count: 0, lastAt: 0 })

  const handleTap = () => {
    const now = Date.now()
    const { count, lastAt } = taps.current
    const next = now - lastAt <= TAP_GAP_MS ? count + 1 : 1
    taps.current = { count: next, lastAt: now }
    if (next !== TAPS_TO_OPEN) return
    router.push(reviewHref)
  }

  return (
    <div
      onClick={handleTap}
      className="size-20 shrink-0 touch-manipulation overflow-hidden rounded-3xl bg-white shadow-lg shadow-primary-500/15 select-none tall:size-24"
    >
      <Image
        src="/icon.svg"
        alt="포퐁 앱 아이콘"
        width={96}
        height={96}
        priority
        unoptimized
        draggable={false}
        className="size-full"
      />
    </div>
  )
}

export { AppIconReviewEntry }
