import { createPageMetadata } from '@/shared/lib/metadata'

import { Suspense } from 'react'
import { requireAuth } from '@/features/auth/server'
import { ChatPageContent } from './_ui/ChatPageContent'
import { ChatPushNotice } from './_ui/ChatPushNotice'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({ title: PAGE_TITLE.chat, noIndex: true })

interface ChatPageProps {
  searchParams: Promise<{ roomId?: string | string[] }>
}

const ChatPage = async ({ searchParams }: ChatPageProps) => {
  const { roomId } = await searchParams
  const selectedRoomId = Array.isArray(roomId) ? roomId[0] : roomId
  const returnUrl = selectedRoomId ? `/chat?roomId=${encodeURIComponent(selectedRoomId)}` : '/chat'

  // 채팅 쿼리를 실행하는 클라이언트 화면을 렌더하기 전에 로그인 쿠키를 확인한다.
  await requireAuth(returnUrl)

  return (
    // 틀을 채우는 앱 화면 — 폰·태블릿은 틀 위아래 여백 없이, PC 는 다른 화면과 같은 여백 안을 채운다 (globals.css)
    <div data-page-fill>
      <Suspense fallback={null}>
        <ChatPageContent />
        <ChatPushNotice />
      </Suspense>
    </div>
  )
}

export default ChatPage
