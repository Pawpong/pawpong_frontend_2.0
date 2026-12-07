import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { ProfileEditContent } from '@/app/(main)/(narrow)/profile/edit/_ui/ProfileEditContent'
import { apiClient } from '@/shared/api'

// 브리더 관리 프로필은 화면이 뜬 뒤 따로 온다 — 늦게 와도 품종 칸에 보여야 하고,
// 품종 칸을 지나가기만 해도 품종이 지워져 저장되면 안 된다 (#779)

const SUB = 'a'.repeat(24)
let patches: { url: string; body: unknown }[] = []

beforeEach(() => {
  patches = []
  const part = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '')
  const exp = Math.floor(Date.now() / 1000) + 3600
  document.cookie = `accessToken=${part({ alg: 'none' })}.${part({ sub: SUB, role: 'breeder', exp })}.x; path=/`
  document.cookie = 'userRole=breeder; path=/'
  vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
    const ok = (data: unknown) => ({ data: { success: true, data } })
    if (url.endsWith('/profile/me'))
      return ok({
        role: 'breeder',
        userId: SUB,
        nickname: '브리더',
        bio: '소개',
        bpm: 0,
        followerCount: 0,
        followingCount: 0,
      })
    if (url.endsWith('/breeder-management/profile')) {
      await new Promise((resolve) => setTimeout(resolve, 500)) // 화면보다 늦게 온다
      return ok({
        breederId: SUB,
        breederName: '브리더',
        breederEmail: 'b@example.com',
        breeds: ['말티즈', '푸들'],
        marketingAgreed: false,
      })
    }
    if (url.endsWith('/districts')) return ok([])
    return ok(null)
  })
  vi.spyOn(apiClient, 'patch').mockImplementation(async (url, body) => {
    patches.push({ url, body })
    return { data: { success: true, data: {} } }
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  document.cookie = 'userRole=; path=/; max-age=0'
  document.cookie = 'accessToken=; path=/; max-age=0'
})

test('관리 프로필이 늦게 와도 품종이 보이고, 품종 칸을 지나 소개만 고쳐도 품종을 지우지 않는다', async () => {
  await render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ProfileEditContent />
    </QueryClientProvider>,
  )
  const breeds = page.getByPlaceholder('품종을 콤마(,)로 구분해 입력해주세요')
  await expect.element(breeds).toHaveValue('말티즈, 푸들')

  // 품종 칸을 눌렀다가 소개로 넘어가 소개만 고친다
  await breeds.click()
  await page.getByPlaceholder('나를 한 줄로 소개해주세요').fill('소개 수정')
  await page.getByRole('button', { name: '프로필 적용' }).click()
  await page.getByRole('button', { name: '적용하기' }).click()
  await vi.waitFor(() => expect(patches.length).toBeGreaterThan(0))
  await new Promise((resolve) => setTimeout(resolve, 300))
  expect(patches.some(({ body }) => JSON.stringify(body).includes('breeds'))).toBe(false)
})
