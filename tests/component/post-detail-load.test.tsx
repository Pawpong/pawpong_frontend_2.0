import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { PostDetailPanel } from '@/app/(main)/(page)/community/_ui/PostDetailPanel'
import { communityQueries } from '@/entities/community'
import { ApiError, apiClient } from '@/shared/api'
import type { CommunityPostDetail } from '@/shared/types'

// 한 번 열린 글이 지워지거나 공개 범위가 바뀌면 캐시가 남아 있어도 본문·반응을 내리고 안내한다.
// 일시 실패(5xx)는 보이던 글을 그대로 둔다 (#766)

const POST: CommunityPostDetail = {
  postId: 'p1',
  authorId: 'a1',
  authorModel: 'Adopter',
  authorNickname: '글쓴이',
  title: '산책 다녀왔어요',
  body: '오늘 공원에서 오래 걸었어요',
  photoUrls: [],
  visibility: 'public',
  status: 'published',
  likeCount: 0,
  commentCount: 0,
  saveCount: 0,
  viewCount: 0,
  createdAt: '2026-12-01T00:00:00.000Z',
  commentPreview: [],
  isLiked: false,
  isSaved: false,
  authorActivity: null,
}
const EMPTY_PAGE = {
  items: [],
  pagination: {
    currentPage: 1,
    pageSize: 20,
    totalItems: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  },
}

let detailError: ApiError

beforeEach(() => {
  vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
    if (url.endsWith('/community/posts/p1')) throw detailError
    return { data: { success: true, data: EMPTY_PAGE } }
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

const renderPost = (layout: 'page' | 'stacked', onClose?: () => void) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  // 한 번 열려 캐시에 남은 글
  client.setQueryData(communityQueries.detail('p1').queryKey, POST)
  return render(
    <QueryClientProvider client={client}>
      <PostDetailPanel postId="p1" layout={layout} onClose={onClose} />
    </QueryClientProvider>,
  )
}

test('캐시가 있던 글이 지워지면(400) 본문을 내리고 다시 시도 없이 커뮤니티로', async () => {
  detailError = new ApiError('해당 게시글을 찾을 수 없습니다.', 400)
  await renderPost('page')

  await expect.element(page.getByText('삭제되었거나 볼 수 없는 게시글이에요.')).toBeVisible()
  await expect.element(page.getByText('오늘 공원에서 오래 걸었어요')).not.toBeInTheDocument()
  await expect.element(page.getByRole('button', { name: /좋아요/ })).not.toBeInTheDocument()
  await expect
    .element(page.getByRole('link', { name: /커뮤니티로 가기/ }))
    .toHaveAttribute('href', '/community')
  await expect.element(page.getByRole('button', { name: '다시 시도' })).not.toBeInTheDocument()
})

test('팔로워 전용으로 바뀐 글 — 비로그인 팝업은 그 글 상세로 돌아오는 로그인 버튼', async () => {
  detailError = new ApiError('팔로워에게만 공개된 게시글입니다.', 400)
  await renderPost('stacked', () => {})

  await expect.element(page.getByText('팔로워에게만 공개된 게시글이에요.')).toBeVisible()
  // 홈에서 연 팝업도 주소창(홈)이 아니라 글 상세로 돌아온다
  await expect
    .element(page.getByRole('link', { name: /로그인하기/ }))
    .toHaveAttribute('href', '/login?returnUrl=%2Fcommunity%2Fpost%2Fp1')
})

test('팝업에서는 목록으로 가는 대신 기존 닫기 동작으로 닫는다', async () => {
  detailError = new ApiError('해당 게시글을 찾을 수 없습니다.', 400)
  const onClose = vi.fn()
  await renderPost('stacked', onClose)

  await page.getByRole('button', { name: /닫기/ }).click()
  expect(onClose).toHaveBeenCalledTimes(1)
})

test('일시 실패(500)는 보이던 글을 그대로 두고 위에 작게 알린다', async () => {
  detailError = new ApiError('서버 오류', 500)
  await renderPost('page')

  await expect.element(page.getByText('최신 정보를 불러오지 못했어요.')).toBeVisible()
  await expect.element(page.getByText('오늘 공원에서 오래 걸었어요')).toBeVisible()
})
