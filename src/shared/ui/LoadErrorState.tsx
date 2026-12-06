'use client'

import type { ReactNode } from 'react'
import type { LoadErrorView } from '@/shared/api'
import { withReturnUrl } from '@/shared/lib/normalizeReturnUrl'
import { AlertMessage } from './AlertMessage'
import { AsyncState } from './AsyncState'
import { DetailLink } from './DetailLink'
import { RetryButton } from './RetryButton'

type LoadErrorExit = { label: string; href: string } | { label: string; onClick: () => void }

interface LoadErrorStateProps {
  /** 안내 종류 (readLoadResult 의 view) */
  view: LoadErrorView
  /** gone — 없어졌거나 볼 수 없는 콘텐츠 문구. 다시 시도해도 같아서 다시 시도를 두지 않는다 */
  goneMessage: ReactNode
  /** gone·forbidden 에서 나가는 길 — 페이지는 목록으로, 팝업은 닫기 */
  exit?: LoadErrorExit
  /** failed·busy 문구 — "분양글을 불러오지 못했어요." */
  failedMessage: string
  onRetry: () => void
  isRetrying?: boolean
  /** auth — 로그인 뒤 돌아올 주소 (팝업은 지금 주소가 아니라 콘텐츠 상세 주소) */
  returnUrl?: string
  /**
   * block: 본문 대신 그린다(처음부터 못 받았거나, 없어졌거나, 볼 수 없게 된 경우).
   * inline: 이미 보이던 본문 위에 작게 — 일시 실패라 본문은 그대로 둔다.
   */
  layout?: 'block' | 'inline'
  className?: string
}

const BUSY_MESSAGE = '요청이 많아요. 잠시 후 다시 시도해 주세요.'

const ExitLink = ({ exit }: { exit?: LoadErrorExit }) =>
  exit &&
  ('href' in exit ? (
    <DetailLink href={exit.href} label={exit.label} className="min-h-11" />
  ) : (
    <DetailLink variant="button" onClick={exit.onClick} label={exit.label} className="min-h-11" />
  ))

/**
 * 상세 화면 조회 실패 안내 — 판정(readLoadResult)·문구·나가는 길을 받아 그리기만 한다.
 * 무엇을 '없음'으로 볼지는 상세 쿼리(toUnavailable)가, 본문을 내릴지는 readLoadResult 가 정한다.
 */
const LoadErrorState = ({
  view,
  goneMessage,
  exit,
  failedMessage,
  onRetry,
  isRetrying,
  returnUrl = '/',
  layout = 'block',
  className,
}: LoadErrorStateProps) => {
  if (layout === 'inline')
    return (
      <div className={className ?? 'mb-4 flex flex-wrap items-center gap-3'}>
        <AlertMessage
          status="error"
          message={view === 'busy' ? BUSY_MESSAGE : '최신 정보를 불러오지 못했어요.'}
        />
        <RetryButton onRetry={onRetry} isRetrying={isRetrying} />
      </div>
    )

  if (view === 'gone')
    return (
      <AsyncState
        status="empty"
        message={goneMessage}
        action={<ExitLink exit={exit} />}
        className={className}
      />
    )
  if (view === 'forbidden')
    return (
      <AsyncState
        status="empty"
        message="볼 수 있는 권한이 없어요."
        action={<ExitLink exit={exit} />}
        className={className}
      />
    )
  if (view === 'auth')
    return (
      <AsyncState
        status="empty"
        message="로그인이 필요해요."
        action={
          <DetailLink
            href={withReturnUrl('/login', returnUrl)}
            label="로그인하기"
            className="min-h-11"
          />
        }
        className={className}
      />
    )
  return (
    <AsyncState
      status="error"
      message={view === 'busy' ? BUSY_MESSAGE : failedMessage}
      onRetry={onRetry}
      isRetrying={isRetrying}
      className={className}
    />
  )
}

export { LoadErrorState }
export type { LoadErrorStateProps, LoadErrorExit }
