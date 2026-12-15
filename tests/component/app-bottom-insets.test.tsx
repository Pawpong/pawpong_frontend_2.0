import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { ChatRoomList } from '@/app/(main)/(page)/chat/_ui/ChatRoomList'
import { chatQueries } from '@/entities/chat'
import type { ChatRoomResponseDto } from '@/shared/types'
import { FooterCtaBar } from '@/shared/ui'

const root = document.documentElement
afterEach(() => {
  root.style.removeProperty('--header-h')
  root.style.removeProperty('--pawpong-native-bottom')
})

test('채팅 목록은 탭 뒤로 내려가고 마지막 행만 탭 위로 올릴 수 있다', async () => {
  await page.viewport(402, 812)
  root.style.setProperty('--header-h', '0px')
  root.style.setProperty('--pawpong-native-bottom', '34px')
  const client = new QueryClient({ defaultOptions: { queries: { refetchOnMount: false } } })
  const rooms: ChatRoomResponseDto[] = Array.from({ length: 18 }, (_, i) => ({
    roomId: String(i),
    counterpart: { userId: String(i), nickname: `대화 상대 ${i}`, role: 'adopter' },
    status: 'active',
    unreadCount: 0,
    createdAt: '2026-12-01T00:00:00Z',
  }))
  client.setQueryData(chatQueries.rooms().queryKey, rooms)
  const screen = await render(
    <QueryClientProvider client={client}>
      <ChatRoomList onSelectRoom={() => {}} />
    </QueryClientProvider>,
  )
  const last = screen.getByText('대화 상대 17').element()
  const list = last.closest<HTMLElement>('.overflow-y-auto')!
  expect(list.getBoundingClientRect().bottom).toBeCloseTo(window.innerHeight, 0)
  expect(last.getBoundingClientRect().bottom).toBeGreaterThan(window.innerHeight)
  list.scrollTop = list.scrollHeight
  expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight - 64 - 34)
})

test('홈 표시줄 높이가 바뀌어도 고정 바 배경은 바닥에 있고 버튼만 올라간다', async () => {
  await page.viewport(360, 780)
  const screen = await render(<FooterCtaBar primary={{ label: '신청하기' }} />)
  const button = screen.getByRole('button', { name: '신청하기' }).element()
  const bar = button.closest('.fixed')!
  const start = button.getBoundingClientRect().bottom
  for (const inset of [24, 48, 34, 0]) {
    root.style.setProperty('--pawpong-native-bottom', `${inset}px`)
    expect(bar.getBoundingClientRect().bottom).toBe(window.innerHeight)
    expect(button.getBoundingClientRect().bottom).toBeCloseTo(start - inset, 0)
  }
})
