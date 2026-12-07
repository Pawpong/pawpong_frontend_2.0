import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { ProfileEditContent } from '@/app/(main)/(narrow)/profile/edit/_ui/ProfileEditContent'
import { breederQueries } from '@/entities/breeder'
import { apiClient } from '@/shared/api'
import type { BreederProfileResponseDto } from '@/shared/types'

// 다른 탭에서 계정이 바뀌어도 앞 계정의 프로필이 새 계정으로 보이거나 저장되면 안 된다 (#778)

type Role = 'adopter' | 'breeder'
type Account = { sub: string; role: Role; nickname: string; bio: string; breeds: string[] }
const A: Account = {
  sub: 'a'.repeat(24),
  role: 'adopter',
  nickname: '입양자A',
  bio: 'A의 소개',
  breeds: [],
}
const B: Account = {
  sub: 'b'.repeat(24),
  role: 'adopter',
  nickname: '입양자B',
  bio: 'B의 소개',
  breeds: [],
}
const BA: Account = { ...A, role: 'breeder', nickname: '브리더A', breeds: ['A의 품종'] }
const BB: Account = { ...B, role: 'breeder', nickname: '브리더B', breeds: ['B의 품종'] }

let current: Account = A
/** 이 계정의 응답을 붙잡아 둔다 */
let hold: { account: Account; arrived: Promise<void> } | null = null
let writes: string[] = []

const loginAs = (account: Account) => {
  current = account
  const part = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '')
  const exp = Math.floor(Date.now() / 1000) + 3600
  const token = `${part({ alg: 'none' })}.${part({ sub: account.sub, role: account.role, exp })}.x`
  document.cookie = `accessToken=${token}; path=/`
  document.cookie = `userRole=${account.role}; path=/`
}

const holdFor = (account: Account) => {
  let release = () => {}
  hold = {
    account,
    arrived: new Promise((resolve) => {
      release = resolve
    }),
  }
  return () => release()
}

const ok = (data: unknown) => ({ data: { success: true, data } })
const breederProfileOf = (account: Account) => ({
  breederId: account.sub,
  breederName: account.nickname,
  breederEmail: `${account.nickname}@example.com`,
  breeds: account.breeds,
  marketingAgreed: false,
})

beforeEach(() => {
  hold = null
  writes = []
  loginAs(A)
  vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
    const account = current
    if (hold?.account === account) await hold.arrived
    if (url.endsWith('/profile/me'))
      return ok({
        role: account.role,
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
        emailAddress: `${account.nickname}@example.com`,
        accountStatus: 'active',
        authProvider: 'kakao',
        marketingAgreed: false,
        counselDefaultProfile: {},
        createdAt: '',
        updatedAt: '',
      })
    if (url.endsWith('/breeder-management/profile')) return ok(breederProfileOf(account))
    if (url.endsWith('/districts')) return ok([])
    return ok(null)
  })
  vi.spyOn(apiClient, 'patch').mockImplementation(async (url, body) => {
    writes.push(`PATCH ${url} ${JSON.stringify(body)}`)
    return ok({})
  })
  vi.spyOn(apiClient, 'post').mockImplementation(async (url) => {
    writes.push(`POST ${url}`)
    return ok({ cdnUrl: 'https://cdn.example/a.png', fileName: 'a.png' })
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  document.cookie = 'userRole=; path=/; max-age=0'
  document.cookie = 'accessToken=; path=/; max-age=0'
})

const NAME = '활동명을 입력해주세요'
const BIO = '나를 한 줄로 소개해주세요'
const BREEDS = '품종을 콤마(,)로 구분해 입력해주세요'

const renderEdit = (client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) =>
  render(
    <QueryClientProvider client={client}>
      <ProfileEditContent />
    </QueryClientProvider>,
  )

const apply = async () => {
  await page.getByRole('button', { name: '프로필 적용' }).click()
  await page.getByRole('button', { name: '적용하기' }).click()
}

test('다른 탭에서 계정이 바뀌면 앞 계정 값을 남기지 않고 새 계정 프로필로 다시 채운다', async () => {
  await renderEdit()
  await expect.element(page.getByPlaceholder(NAME)).toHaveValue('입양자A')
  await expect.element(page.getByPlaceholder(BIO)).toHaveValue('A의 소개')
  const historyLength = window.history.length

  // 새 계정의 프로필 응답은 늦게 온다 — 그 사이 앞 계정 캐시로 다시 채우면 안 된다
  const release = holdFor(B)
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

test('계정이 바뀐 걸 알아채기 전에 적용해도 앞 계정의 수정은 새 계정으로 저장되지 않는다', async () => {
  await renderEdit()
  await page.getByPlaceholder(NAME).fill('A가 고친 활동명')

  // 다른 탭에서 B 로 로그인 — 이 탭은 아직 신호를 받지 못했다
  loginAs(B)
  await apply()
  await new Promise((resolve) => setTimeout(resolve, 500))
  expect(writes).toEqual([])
})

test('브리더가 대표사진을 바꿔 적용할 때 계정이 이미 바뀌었으면 사진도 프로필도 보내지 않는다', async () => {
  loginAs(BA)
  await renderEdit()
  await expect.element(page.getByPlaceholder(BREEDS)).toHaveValue('A의 품종')
  // 대표사진 칸(여러 장) — 프로필 사진 칸은 고르는 즉시 올라가 이 경로와 다르다
  const input = document.querySelector<HTMLInputElement>('input[type="file"][multiple]')
  const png = Uint8Array.from(
    atob(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    ),
    (c) => c.charCodeAt(0),
  )
  await userEvent.upload(input!, new File([png], 'a.png', { type: 'image/png' }))
  await page.getByRole('button', { name: '프로필 적용' }).click()
  // 확인 창을 띄운 사이 다른 탭에서 B 로그인 — 이 탭은 신호를 받지 못했다.
  // 업로드·저장은 실제 요청 직전에 폼을 연 계정인지 확인하므로, 사진 처리 중에 바뀌어도 같은 지점에서 막힌다
  loginAs(BB)
  await page.getByRole('button', { name: '적용하기' }).click()
  await new Promise((resolve) => setTimeout(resolve, 800))
  expect(writes).toEqual([])
})

test('앞 계정의 브리더 관리 프로필 캐시가 남아 있어도 새 계정 품종·이메일만 보이고 채운다', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  // 앞 계정 A 의 관리 프로필이 캐시에 남아 있고, 지금은 B 로 로그인한 상태
  client.setQueryData(
    breederQueries.myProfile().queryKey,
    breederProfileOf(BA) as BreederProfileResponseDto,
  )
  loginAs(BB)
  const release = holdFor(BB)
  await renderEdit(client)
  await new Promise((resolve) => setTimeout(resolve, 300))
  await expect.element(page.getByText('브리더A@example.com')).not.toBeInTheDocument()

  release()
  await expect.element(page.getByPlaceholder(BREEDS)).toHaveValue('B의 품종')
  await expect.element(page.getByText('브리더B@example.com')).toBeVisible()
  await expect.element(page.getByText('브리더A@example.com')).not.toBeInTheDocument()
  // 아무것도 고치지 않았으니 앞 계정 품종이 섞여 저장될 일도 없다
  await expect.element(page.getByRole('button', { name: '프로필 적용' })).toBeDisabled()
})
