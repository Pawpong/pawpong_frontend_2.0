import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { ReceivedReviewDetailContent } from '@/app/(main)/(page)/activity/received-reviews/[reviewId]/_ui/ReceivedReviewDetailContent'
import { breederQueries } from '@/entities/breeder'
import { ApiError, apiClient } from '@/shared/api'

// 받은 후기 상세는 목록을 1쪽부터 훑지 않고 후기 하나만 받는다 (#759, 백엔드 #345)

const review = (reviewId: string, content: string) => ({
  reviewId,
  adopterId: 'adopter-1',
  adopterName: '입양자',
  rating: 0,
  content,
  writtenAt: '2026-12-01T00:00:00.000Z',
  type: 'consultation' as const,
  isVisible: true,
})

let requested: string[] = []

const renderDetail = (
  reviewId: string,
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
) =>
  render(
    <QueryClientProvider client={client}>
      <ReceivedReviewDetailContent reviewId={reviewId} />
    </QueryClientProvider>,
  )

beforeEach(() => {
  requested = []
  vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
    requested.push(url)
    if (url.endsWith('/my-reviews/r-old'))
      return { data: { success: true, data: review('r-old', '오래전에 받은 후기') } }
    throw new ApiError('후기를 찾을 수 없습니다.', 404)
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

test('알림·링크로 바로 들어오면 목록을 훑지 않고 그 후기 하나만 받는다', async () => {
  await renderDetail('r-old')

  await expect.element(page.getByText('오래전에 받은 후기')).toBeVisible()
  expect(requested).toEqual(['/api/v2/breeder-management/my-reviews/r-old'])
})

test('목록에서 눌러 들어오면 받아 둔 항목을 그대로 써 요청하지 않는다', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(breederQueries.myReviews({}, 20).queryKey, {
    pages: [
      {
        items: [review('r-1', '목록에 있던 후기')],
        pagination: {
          currentPage: 1,
          pageSize: 20,
          totalItems: 1,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        },
      },
    ],
    pageParams: [1],
  })
  await renderDetail('r-1', client)

  await expect.element(page.getByText('목록에 있던 후기')).toBeVisible()
  expect(requested).toEqual([])
})

test('없거나 남의 후기면 다시 시도 대신 찾을 수 없다고 알린다', async () => {
  await renderDetail('r-gone')

  await expect.element(page.getByText('후기를 찾을 수 없어요.')).toBeVisible()
  await expect.element(page.getByRole('button', { name: '다시 시도' })).not.toBeInTheDocument()
  expect(requested).toHaveLength(1)
})
