'use client'

import * as Sentry from '@sentry/nextjs'
import { useEffect } from 'react'
import { needsDocumentReload, recoverPageError } from '@/shared/lib/pageErrorRecovery'
import { RetryButton } from './RetryButton'
import { Button } from './Button'
import { FullPageMessage, type FullPageMessageProps } from './FullPageMessage'

interface ErrorBoundaryUIProps {
  error: Error & { digest?: string }
  /** 다시 시도 — 화면 경계는 Next 의 retry()(다시 가져와서 다시 그림)를, 전역·로그인·가입은 reset() 을 넘긴다 */
  reset: () => void
  title?: string
  description?: string
  layout?: FullPageMessageProps['layout']
}

export function ErrorBoundaryUI({
  error,
  reset,
  title = '문제가 생겼어요',
  description = '페이지를 불러오지 못했어요.',
  layout,
}: ErrorBoundaryUIProps) {
  const reloadRequired = needsDocumentReload(error)

  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <FullPageMessage
      layout={layout}
      badge="잠시 쉬어갈게요"
      title={title}
      description={
        <p>
          {description}
          <br />
          잠시 후 다시 시도해 주세요.
        </p>
      }
      actions={
        <>
          {reloadRequired ? (
            <Button
              onClick={() => recoverPageError(error, reset, () => window.location.reload())}
              size="lg"
              width="full"
            >
              페이지 새로 불러오기
            </Button>
          ) : (
            <RetryButton
              onRetry={() => recoverPageError(error, reset, () => window.location.reload())}
            />
          )}
          <Button
            onClick={() => window.location.assign('/')}
            intent="secondary"
            size="lg"
            width="full"
          >
            홈으로 가기
          </Button>
        </>
      }
    />
  )
}
