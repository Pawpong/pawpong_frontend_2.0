'use client'

import { useEffect, useRef } from 'react'
import { RetryButton } from './RetryButton'

interface InfiniteScrollTriggerProps {
  onIntersect: () => void
  hasNextPage: boolean
  isFetchingNextPage: boolean
  /**
   * 다음 페이지 요청이 실패했는지 (useInfiniteQuery 의 isFetchNextPageError).
   * 꼭 넘긴다 — 실패를 모르면 '불러오는 중'이 끝나자마자 감시가 다시 붙어 같은 요청을 끝없이 보낸다
   * (커뮤니티 2페이지 503 에 6.5초 동안 11번). 실패하면 자동 요청을 멈추고 '다시 시도'로만 부른다.
   */
  isError: boolean
  rootMargin?: string
}

const InfiniteScrollTrigger = ({
  onIntersect,
  hasNextPage,
  isFetchingNextPage,
  isError,
  rootMargin = '200px',
}: InfiniteScrollTriggerProps) => {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !hasNextPage || isFetchingNextPage || isError) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) onIntersect()
      },
      { rootMargin },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, isError, onIntersect, rootMargin])

  if (!hasNextPage) return null

  if (isError)
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-center gap-3 py-4 text-body-md text-neutral-700"
      >
        다음 목록을 불러오지 못했어요.
        <RetryButton onRetry={onIntersect} isRetrying={isFetchingNextPage} />
      </div>
    )

  // 높이가 0이면 overflow-hidden 목록의 끝에서 교차 영역이 사라져 다음 페이지가 멈출 수 있다.
  return <div ref={ref} className="h-px" aria-hidden="true" />
}

export { InfiniteScrollTrigger }
