'use client'

import { ROUTE_ERROR_MESSAGES, RouteErrorView } from '@/widgets/route-error'

/**
 * (main) 아래 화면의 렌더 오류 — 레이아웃(헤더·탭바·쿼리 캐시)은 그대로 두고 본문만 바꾼다.
 * 없으면 global-error 까지 올라가 앱 셸이 통째로 사라진다. API 실패는 화면 안에서 처리하므로
 * (QueryProvider throwOnError) 여기로 오지 않는다. 이 레이아웃 자체의 오류는 global-error 가 맡는다.
 * 다시 시도는 retry() — reset() 과 달리 서버 내용을 다시 가져와서 다시 그린다.
 */
export default function MainError({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  return (
    <RouteErrorView
      error={error}
      reset={retry}
      layout="embedded"
      {...ROUTE_ERROR_MESSAGES.global}
    />
  )
}
