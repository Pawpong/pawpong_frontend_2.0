'use client'

import { useRouter } from 'next/navigation'
import { goBackFromScreen } from '@/shared/lib/nativeStack'
import { NavigationBar } from '@/shared/ui'

/**
 * 분양 상세 맨 위 뒤로가기 — 화면 이름은 본문(분양글 제목)이 맡아 제목은 비운다 (공개 홈과 같은 구성).
 * 앱 상세 WebView 면 앱이 닫고, 공유 링크로 바로 열었으면 탐색으로 보낸다.
 * PC(lap+)는 로고 바가 있고 2단 레일이 화면을 채워 두지 않는다.
 */
const AdoptionDetailBackBar = () => {
  const router = useRouter()
  return (
    <NavigationBar
      title=""
      onBack={() => goBackFromScreen(router, '/explore')}
      className="lap:hidden"
    />
  )
}

export { AdoptionDetailBackBar }
