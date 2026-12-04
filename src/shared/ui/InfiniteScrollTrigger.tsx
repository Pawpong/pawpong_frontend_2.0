'use client'

import { useEffect, useRef } from 'react'
import { RetryButton } from './RetryButton'

/** useInfiniteQuery 결과에서 트리거가 읽는 값 — 쿼리 결과를 그대로 넘긴다 */
interface InfiniteScrollQuery {
  /** 끝나면 그 시점의 쿼리 상태로 resolve 된다 (실패해도 reject 하지 않는다) */
  fetchNextPage: (options?: {
    cancelRefetch?: boolean
  }) => Promise<{ hasNextPage: boolean; isFetchNextPageError: boolean }>
  hasNextPage: boolean
  isFetchingNextPage: boolean
  isFetchNextPageError: boolean
}

interface InfiniteScrollTriggerProps {
  query: InfiniteScrollQuery
  /** 화면이 자동 로드를 끌 때만 넘긴다 (예: 첫 로딩 실패를 화면 안내가 맡는 댓글). 끄면 아무것도 그리지 않는다 */
  enabled?: boolean
  rootMargin?: string
}

/**
 * 목록 끝이 보이면 다음 페이지를 부른다.
 * 다음 페이지가 실패하면 자동 요청을 멈추고 '다시 시도'로만 부른다 — 실패를 모르면 '불러오는 중'이 끝나자마자
 * 감시가 다시 붙어 같은 요청을 끝없이 보낸다(커뮤니티 2페이지 503 에 6.5초 동안 11번, #740).
 */
const InfiniteScrollTrigger = ({
  query,
  enabled = true,
  rootMargin = '200px',
}: InfiniteScrollTriggerProps) => {
  // 쿼리 객체는 렌더마다 새로 만들어져 의존성에 넣지 않는다. fetchNextPage 는 렌더가 바뀌어도 같은 함수다.
  const { fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } = query
  const ref = useRef<HTMLDivElement>(null)
  const active = enabled && hasNextPage

  useEffect(() => {
    const el = ref.current
    if (!el || !active || isFetchingNextPage || isFetchNextPageError) return

    let disposed = false
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        // 이미 보이는 요소는 새 교차 알림이 없다. 응답이 빨라 '불러오는 중'이 렌더되지 않고 지나가면
        // 이 effect 도 다시 돌지 않으므로, 끝나면 다시 관찰해 목록 끝이 아직 보이는지 다시 받는다.
        // 다시 관찰할지는 렌더를 기다리지 않고 응답 결과로 정한다 — 실패 직후 한 번 더 부르지 않게.
        observer.unobserve(el)
        // 목록 전체를 다시 받는 중이면(줄 삭제 뒤 쪽 경계 맞추기 등) 끝나길 기다린다 — 끊고 예전 쪽 번호로
        // 다음 쪽을 받으면 당겨진 줄을 건너뛴다. 끝난 뒤 결과로 다시 관찰해 새 쪽 번호로 이어 받는다.
        void fetchNextPage({ cancelRefetch: false }).then((result) => {
          if (!disposed && result.hasNextPage && !result.isFetchNextPageError) observer.observe(el)
        })
      },
      { rootMargin },
    )

    observer.observe(el)
    return () => {
      disposed = true
      observer.disconnect()
    }
  }, [active, isFetchingNextPage, isFetchNextPageError, fetchNextPage, rootMargin])

  if (!active) return null

  if (isFetchNextPageError)
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-center gap-3 py-4 text-body-md text-neutral-700"
      >
        다음 목록을 불러오지 못했어요.
        <RetryButton onRetry={() => void fetchNextPage()} isRetrying={isFetchingNextPage} />
      </div>
    )

  // 높이가 0이면 overflow-hidden 목록의 끝에서 교차 영역이 사라져 다음 페이지가 멈출 수 있다.
  return <div ref={ref} className="h-px" aria-hidden="true" />
}

export { InfiniteScrollTrigger }
export type { InfiniteScrollQuery }
