import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { RetryButton } from './RetryButton'
import { EmptyState } from './EmptyState'
import { LoadingSpinner } from './LoadingSpinner'

interface AsyncStateProps {
  status: 'loading' | 'error' | 'empty'
  message: ReactNode
  action?: ReactNode
  /** 오류일 때 action보다 우선한다. 다른 상태에서는 action을 그대로 사용한다. */
  onRetry?: () => void
  isRetrying?: boolean
  className?: string
}

/**
 * 상세·목록 화면이 같은 높이와 타이포로 로딩/오류/빈 상태를 알리는 공통 상태 블록.
 * 오류는 빈 데이터일 때만 이 컴포넌트로 대체하고, 이전 데이터가 있으면 화면을 유지한다.
 */
// EmptyState 와 동일하던 컨테이너를 제거하고 위임 (일러스트는 empty 에서만 노출)
const AsyncState = ({ status, message, action, onRetry, isRetrying, className }: AsyncStateProps) =>
  // 로딩은 글자만 덩그러니 두지 않고 발바닥 표시로 대신한다. 문구는 화면 낭독기용으로 남긴다.
  status === 'loading' ? (
    <LoadingSpinner label={message} className={cn('px-4 py-10', className)} />
  ) : (
    <EmptyState
      role={status === 'error' ? 'alert' : 'status'}
      illustration={status === 'empty'}
      message={message}
      action={
        status === 'error' && onRetry ? (
          <RetryButton onRetry={onRetry} isRetrying={isRetrying} />
        ) : (
          action
        )
      }
      className={className}
    />
  )

export { AsyncState }
