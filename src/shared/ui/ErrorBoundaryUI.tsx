'use client'

import * as Sentry from '@sentry/nextjs'
import { useEffect } from 'react'
import { needsDocumentReload, recoverPageError } from '@/shared/lib/pageErrorRecovery'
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
          {/* 페이지를 대신하는 화면의 대표 버튼이라 목록용 작은 RetryButton(sm) 대신 보조 버튼과 같은 크기로 둔다 —
              위계는 색으로만 나눈다(주 = primary, 보조 = secondary) */}
          <Button
            onClick={() => recoverPageError(error, reset, () => window.location.reload())}
            size="lg"
            width="full"
          >
            {reloadRequired ? '페이지 새로 불러오기' : '다시 시도'}
          </Button>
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
