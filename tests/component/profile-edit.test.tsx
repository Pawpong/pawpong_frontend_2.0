import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { ProfileEditContent } from '@/app/(main)/(narrow)/profile/edit/_ui/ProfileEditContent'
import { apiClient } from '@/shared/api'

// 다른 탭에서 계정을 바꾸면 프로필 편집을 새 계정으로 다시 채운다 — 앞 계정 값이 남은 채 새 계정
// 프로필로 저장되면 안 된다. 다시 띄워도 뒤로가기 기록은 늘지 않는다 (#778)

type Account = { sub: string; nickname: string; bio: string }
const A: Account = { sub: 'a'.repeat(24), nickname: '입양자A', bio: 'A의 소개' }
const B: Account = { sub: 'b'.repeat(24), nickname: '입양자B', bio: 'B의 소개' }

let current: Account = A
/** 이 계정의 프로필 응답을 붙잡아 둔다 */
let hold: { account: Account; arrived: Promise<void> } | null = null

const loginAs = (account: Account) => {
  current = account
  const part = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '')
  const exp = Math.floor(Date.now() / 1000) + 3600
  const token = `${part({ alg: 'none' })}.${part({ sub: account.sub, role: 'adopter', exp })}.x`
  document.cookie = `accessToken=${token}; path=/`
  document.cookie = 'userRole=adopter; path=/'
}

const ok = (data: unknown) => ({ data: { success: true, data } })

beforeEach(() => {
  hold = null
  loginAs(A)
  vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
    const account = current
    if (hold?.account === account) await hold.arrived
    if (url.endsWith('/profile/me'))
      return ok({
        role: 'adopter',
        userId: account.sub,
        nickname: account.nickname,
        bio: account.bio,
        bpm: 0,
        followerCount: 0,
        followingCount: 0,
      })
    if (url.endsWith('/adopter/profile'))
      return ok({
        adopterId: account.sub,
        nickname: account.nickname,
        emailAddress: 'x@example.com',
        accountStatus: 'active',
        authProvider: 'kakao',
        marketingAgreed: false,
        counselDefaultProfile: {},
        createdAt: '',
        updatedAt: '',
      })
    return ok(null)
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  document.cookie = 'userRole=; path=/; max-age=0'
  document.cookie = 'accessToken=; path=/; max-age=0'
})

const NAME = '활동명을 입력해주세요'
const BIO = '나를 한 줄로 소개해주세요'

test('다른 탭에서 계정이 바뀌면 앞 계정 값을 남기지 않고 새 계정 프로필로 다시 채운다', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  await render(
    <QueryClientProvider client={client}>
      <ProfileEditContent />
    </QueryClientProvider>,
  )
  await expect.element(page.getByPlaceholder(NAME)).toHaveValue('입양자A')
  await expect.element(page.getByPlaceholder(BIO)).toHaveValue('A의 소개')
  const historyLength = window.history.length

  // 새 계정의 프로필 응답은 늦게 온다 — 그 사이 앞 계정 캐시로 다시 채우면 안 된다
  let release = () => {}
  hold = {
    account: B,
    arrived: new Promise((resolve) => {
      release = resolve
    }),
  }
  loginAs(B)
  window.dispatchEvent(new Event('pawpong:auth-state-changed'))
  await new Promise((resolve) => setTimeout(resolve, 300))
  await expect.element(page.getByPlaceholder(NAME)).not.toBeInTheDocument()

  release()
  await expect.element(page.getByPlaceholder(NAME)).toHaveValue('입양자B')
  await expect.element(page.getByPlaceholder(BIO)).toHaveValue('B의 소개')
  // 폼을 다시 띄워도 나가기 확인용 기록을 또 쌓지 않는다
  expect(window.history.length).toBe(historyLength)
})
