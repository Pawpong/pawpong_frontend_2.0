'use client'

import { ErrorBoundaryUI, type FullPageMessageProps } from '@/shared/ui'

export interface RouteErrorViewProps {
  error: Error & { digest?: string }
  reset: () => void
  title: string
  description: string
  layout?: FullPageMessageProps['layout']
}

export function RouteErrorView({ error, reset, title, description, layout }: RouteErrorViewProps) {
  return (
    <ErrorBoundaryUI
      error={error}
      reset={reset}
      title={title}
      description={description}
      layout={layout}
    />
  )
}
