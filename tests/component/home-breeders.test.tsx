import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, expect, test, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { PreviewBreeders } from '@/app/(main)/_ui/home/PreviewFeeds'
import { apiClient } from '@/shared/api'
import type { Breeder } from '@/shared/types'

// 홈의 '포퐁과 함께하는 브리더' — 조건 없이 연 브리더 탐색과 같은 조회의 앞 5명을 카드로 보이고 탐색으로 이어진다.
// 관심 여부·공개 레벨도 탐색 응답 그대로 보인다 (#780)

const breeder = (n: number): Breeder => ({
  breederId: `b${n}`,
  breederName: `브리더${n}`,
  petType: 'cat',
  location: '서울특별시',
  mainBreed: '코리안숏헤어',
  isAdoptionAvailable: false,
  favoriteCount: 0,
  isFavorited: false,
  representativePhotos: [],
  totalReviews: 0,
  averageRating: 0,
  createdAt: '2026-11-01T00:00:00.000Z',
})

let requested: { url: string; body: unknown }[] = []

const renderWith = (breeders: Breeder[]) => {
  requested = []
  vi.spyOn(apiClient, 'post').mockImplementation(async (url, body) => {
    requested.push({ url, body })
    return {
      data: {
        success: true,
        data: {
          items: breeders,
          pagination: {
            currentPage: 1,
            pageSize: 20,
            totalItems: breeders.length,
            totalPages: 1,
            hasNextPage: false,
            hasPrevPage: false,
          },
        },
      },
    }
  })
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <PreviewBreeders />
    </QueryClientProvider>,
  )
}

afterEach(() => {
  vi.restoreAllMocks()
})

test('탐색 기본 조회(인기순)의 앞 5명만 카드로 보이고, 전체 보기는 브리더 탐색으로 간다', async () => {
  await renderWith(Array.from({ length: 7 }, (_, i) => breeder(i + 1)))

  await expect.element(page.getByRole('heading', { name: '포퐁과 함께하는 브리더' })).toBeVisible()
  await expect
    .element(page.getByRole('link', { name: /전체 보기/ }))
    .toHaveAttribute('href', '/explore?type=breeder')
  await expect.element(page.getByText('브리더1')).toBeVisible()
  await expect.element(page.getByText('브리더5')).toBeInTheDocument()
  await expect.element(page.getByText('브리더6')).not.toBeInTheDocument()
  await expect
    .element(page.getByRole('link', { name: /브리더1/ }).first())
    .toHaveAttribute('href', '/home/b1')
})

test('관심 등록한 브리더는 별이 켜져 보이고, 공개 레벨 배지가 붙는다 — 탐색 응답 그대로', async () => {
  await renderWith([
    { ...breeder(1), isFavorited: true, level: { value: 3, family: 'first_meeting' } },
    breeder(2),
  ])

  await expect
    .element(page.getByRole('button', { name: '즐겨찾기 해제' }))
    .toHaveAttribute('aria-pressed', 'true')
  await expect
    .element(page.getByRole('button', { name: '즐겨찾기 등록' }))
    .toHaveAttribute('aria-pressed', 'false')
  await expect.element(page.getByText('Lv.3')).toBeInTheDocument()
  // 탐색 '전체 보기' 첫 화면과 같은 조건 — 같은 캐시를 쓴다
  expect(requested[0]).toMatchObject({
    url: expect.stringContaining('/breeder/explore'),
    body: { sortBy: 'favorite' },
  })
})

// 비로그인으로 별을 누르면 요청을 보내지 않고 안내 창을 연다.
// 보내면 401 → 토큰 갱신 실패 → 로그인 화면으로 페이지째 튕겼다 (#787)
test('비로그인으로 별을 누르면 즐겨찾기 요청 없이 로그인 안내 창이 뜬다', async () => {
  await renderWith([breeder(1)])

  await page.getByRole('button', { name: '즐겨찾기 등록' }).click()

  await expect.element(page.getByRole('dialog', { name: '로그인이 필요해요' })).toBeVisible()
  expect(requested.some(({ url }) => url.includes('/adopter/favorite'))).toBe(false)
})

test('로그인했으면 별을 누를 때 안내 창 없이 즐겨찾기 요청을 보낸다', async () => {
  const part = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '')
  const exp = Math.floor(Date.now() / 1000) + 3600
  document.cookie = `accessToken=${part({ alg: 'none' })}.${part({ sub: 'a'.repeat(24), role: 'adopter', exp })}.x; path=/`
  document.cookie = 'userRole=adopter; path=/'
  await renderWith([breeder(1)])

  await page.getByRole('button', { name: '즐겨찾기 등록' }).click()

  await expect.poll(() => requested.some(({ url }) => url.includes('/adopter/favorite'))).toBe(true)
  await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
})

test('보여 줄 브리더가 없으면 빈 안내', async () => {
  await renderWith([])

  await expect.element(page.getByText('아직 소개할 브리더가 없어요.')).toBeVisible()
})
