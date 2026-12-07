import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, expect, test, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { PreviewBreeders } from '@/app/(main)/_ui/home/PreviewFeeds'
import { apiClient } from '@/shared/api'
import type { Breeder } from '@/shared/types'

// 홈의 '포퐁과 함께하는 브리더' — 인기 브리더 API(최대 10명) 중 앞의 5명을 카드로 보이고 탐색으로 이어진다 (#780)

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

const renderWith = (breeders: Breeder[]) => {
  vi.spyOn(apiClient, 'get').mockImplementation(async () => ({
    data: { success: true, data: breeders },
  }))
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

test('인기 브리더 중 앞의 5명만 카드로 보이고, 전체 보기는 브리더 탐색으로 간다', async () => {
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

test('보여 줄 브리더가 없으면 빈 안내', async () => {
  await renderWith([])

  await expect.element(page.getByText('아직 소개할 브리더가 없어요.')).toBeVisible()
})
