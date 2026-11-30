import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { CommunityPostEditor } from '@/app/(main)/(page)/community/_ui/CommunityPostEditor'
import { apiClient } from '@/shared/api'

// 병원 카드로 들어온 글쓰기가 막히지 않는지 (#703 — 접힌 칸에 숨은 병원 이름 때문에 글을 못 올렸다)

const loginAsAdopter = () => {
  const part = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '')
  const exp = Math.floor(Date.now() / 1000) + 3600
  const token = `${part({ alg: 'none' })}.${part({ sub: 'a'.repeat(24), role: 'adopter', exp })}.x`
  document.cookie = `accessToken=${token}; path=/`
  document.cookie = 'userRole=adopter; path=/'
}

const renderWriter = (initialRecord: string) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  // 설정 조회는 서버를 거치지 않게 미리 채운다 (운영 설정과 상관없이 같은 화면을 띄운다)
  client.setQueryData(['community', 'experience', 'config'], {
    enabled: true,
    aiEnabled: false,
    aiNotice: '',
    topics: [{ key: 'clinic', label: '병원 방문·진료 경험' }],
  })
  client.setQueryData(['community', 'review-config'], { enabled: false })
  return render(
    <QueryClientProvider client={client}>
      <CommunityPostEditor initialRecord={initialRecord} />
    </QueryClientProvider>,
  )
}

let saved: Array<{ status?: string; experience?: Record<string, unknown> }> = []

beforeEach(() => {
  saved = []
  loginAsAdopter()
  // 저장 요청은 보내지 않고 내용만 기록한다
  vi.spyOn(apiClient, 'post').mockImplementation(async (_url, body) => {
    saved.push(body as (typeof saved)[number])
    throw new Error('테스트에서는 저장하지 않는다')
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

test('병원 카드로 들어오면 병원 이름 칸이 보이고, 본문만 써도 기록 없이 저장된다', async () => {
  await renderWriter('clinic')

  await expect.element(page.getByLabelText(/^병원 이름\s*필수/)).toBeVisible()

  await page.getByLabelText('이야기 내용').fill('병원 기록 없이 올리는 글')
  await expect.element(page.getByRole('button', { name: '작성하기' })).toBeEnabled()
  await page.getByRole('button', { name: '임시저장' }).click()

  await expect.poll(() => saved.length).toBe(1)
  expect(saved[0].status).toBe('draft')
  expect(saved[0].experience).toMatchObject({ topics: ['clinic'] })
  expect(saved[0].experience).not.toHaveProperty('clinic')
})

test('병원 기록에 하나라도 적고 이름을 비우면, 안내를 눌러 이름 칸으로 간다', async () => {
  await renderWriter('clinic')

  await page.getByLabelText('이야기 내용').fill('대기 시간만 적은 글')
  await page.getByLabelText(/^대기 시간/).fill('10')

  await expect.element(page.getByRole('button', { name: '작성하기' })).toBeDisabled()
  await page.getByRole('button', { name: '방문한 병원 이름을 적어 주세요.' }).click()
  await expect.element(page.getByLabelText(/^병원 이름\s*필수/)).toHaveFocus()
  expect(saved).toHaveLength(0)
})
