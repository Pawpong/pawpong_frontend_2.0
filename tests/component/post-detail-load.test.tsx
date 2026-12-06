import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { PostDetailPanel } from '@/app/(main)/(page)/community/_ui/PostDetailPanel'
import { communityQueries } from '@/entities/community'
import { ApiError, apiClient } from '@/shared/api'
import type { CommunityPostDetail } from '@/shared/types'

// 한 번 열린 글이 지워지거나 공개 범위가 바뀌면 캐시가 남아 있어도 본문·반응을 내리고 안내한다.
// 그 판정은 다음 응답이 500 이거나 캐시가 패치돼도, 팝업을 다시 열어도 유지된다.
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
const GONE_TEXT = '삭제되었거나 볼 수 없는 게시글이에요.'

/** 상세 응답 — 오류면 던지고, 아니면 서버 모양(author 중첩)으로 돌려준다 */
let detailReply: ApiError | { body: string }

beforeEach(() => {
  vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
    if (url.endsWith('/community/posts/p1')) {
      if (detailReply instanceof ApiError) throw detailReply
      const data = { ...POST, ...detailReply, author: { userId: 'a1', nickname: '글쓴이' } }
      return { data: { success: true, data } }
    }
    return { data: { success: true, data: EMPTY_PAGE } }
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

const cachedClient = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  // 한 번 열려 캐시에 남은 글
  client.setQueryData(communityQueries.detail('p1').queryKey, POST)
  return client
}

const renderPost = (
  layout: 'page' | 'stacked',
  { client = cachedClient(), onClose }: { client?: QueryClient; onClose?: () => void } = {},
) =>
  render(
    <QueryClientProvider client={client}>
      <PostDetailPanel postId="p1" layout={layout} onClose={onClose} />
    </QueryClientProvider>,
  )

const refetchDetail = (client: QueryClient) =>
  client.refetchQueries({ queryKey: communityQueries.detail('p1').queryKey })

test('캐시가 있던 글이 지워지면(400) 본문을 내리고 다시 시도 없이 커뮤니티로', async () => {
  detailReply = new ApiError('해당 게시글을 찾을 수 없습니다.', 400)
  await renderPost('page')

  await expect.element(page.getByText(GONE_TEXT)).toBeVisible()
  await expect.element(page.getByText(POST.body)).not.toBeInTheDocument()
  await expect.element(page.getByRole('button', { name: /좋아요/ })).not.toBeInTheDocument()
  await expect
    .element(page.getByRole('link', { name: /커뮤니티로 가기/ }))
    .toHaveAttribute('href', '/community')
  await expect.element(page.getByRole('button', { name: '다시 시도' })).not.toBeInTheDocument()
})

test('지워진 글은 다음 응답이 500 이어도, 캐시가 패치돼도 예전 본문이 되살아나지 않는다', async () => {
  detailReply = new ApiError('해당 게시글을 찾을 수 없습니다.', 400)
  const client = cachedClient()
  await renderPost('page', { client })
  await expect.element(page.getByText(GONE_TEXT)).toBeVisible()

  detailReply = new ApiError('서버 오류', 500)
  await refetchDetail(client)
  await expect.element(page.getByText(GONE_TEXT)).toBeVisible()
  await expect.element(page.getByText(POST.body)).not.toBeInTheDocument()

  // 좋아요·저장·팔로우 패치처럼 커뮤니티 캐시를 훑어 고치는 쓰기 — 이 글이 아니면 값을 그대로 다시 쓴다
  client.setQueriesData({ queryKey: communityQueries.all() }, (data) => data)
  await expect.element(page.getByText(GONE_TEXT)).toBeVisible()
  await expect.element(page.getByText(POST.body)).not.toBeInTheDocument()
})

test('지워진 글 팝업을 닫았다 다시 열어도 안내가 남는다 — 다시 열 때 500 이어도', async () => {
  detailReply = new ApiError('해당 게시글을 찾을 수 없습니다.', 400)
  const client = cachedClient()
  const first = await renderPost('stacked', { client, onClose: () => {} })
  await expect.element(page.getByText(GONE_TEXT)).toBeVisible()
  await first.unmount()

  detailReply = new ApiError('서버 오류', 500)
  await renderPost('stacked', { client, onClose: () => {} })
  await expect.element(page.getByText(GONE_TEXT)).toBeVisible()
  await expect.element(page.getByText(POST.body)).not.toBeInTheDocument()
})

test('다시 볼 수 있게 되면(성공) 새 본문을 보인다', async () => {
  detailReply = new ApiError('해당 게시글을 찾을 수 없습니다.', 400)
  const client = cachedClient()
  await renderPost('page', { client })
  await expect.element(page.getByText(GONE_TEXT)).toBeVisible()

  detailReply = { body: '다시 전체 공개로 바꿨어요' }
  await refetchDetail(client)
  await expect.element(page.getByText('다시 전체 공개로 바꿨어요')).toBeVisible()
  await expect.element(page.getByText(GONE_TEXT)).not.toBeInTheDocument()
})

test('팔로워 전용으로 바뀐 글 — 비로그인 팝업은 그 글 상세로 돌아오는 로그인 버튼', async () => {
  detailReply = new ApiError('팔로워에게만 공개된 게시글입니다.', 400)
  await renderPost('stacked', { onClose: () => {} })

  await expect.element(page.getByText('팔로워에게만 공개된 게시글이에요.')).toBeVisible()
  // 홈에서 연 팝업도 주소창(홈)이 아니라 글 상세로 돌아온다
  await expect
    .element(page.getByRole('link', { name: /로그인하기/ }))
    .toHaveAttribute('href', '/login?returnUrl=%2Fcommunity%2Fpost%2Fp1')
})

test('팝업에서는 목록으로 가는 대신 기존 닫기 동작으로 닫는다', async () => {
  detailReply = new ApiError('해당 게시글을 찾을 수 없습니다.', 400)
  const onClose = vi.fn()
  await renderPost('stacked', { onClose })

  await page.getByRole('button', { name: /닫기/ }).click()
  expect(onClose).toHaveBeenCalledTimes(1)
})

test('캐시가 있는 글에 401 이 끝내 오면 본문을 내리고 로그인 버튼 — 다음 500·캐시 패치에도 유지', async () => {
  detailReply = new ApiError('로그인이 필요합니다.', 401)
  const client = cachedClient()
  await renderPost('page', { client })

  await expect.element(page.getByText('로그인이 필요해요.')).toBeVisible()
  await expect
    .element(page.getByRole('link', { name: /로그인하기/ }))
    .toHaveAttribute('href', '/login?returnUrl=%2Fcommunity%2Fpost%2Fp1')
  await expect.element(page.getByText(POST.body)).not.toBeInTheDocument()

  detailReply = new ApiError('서버 오류', 500)
  await refetchDetail(client)
  client.setQueriesData({ queryKey: communityQueries.all() }, (data) => data)
  await expect.element(page.getByText('로그인이 필요해요.')).toBeVisible()
  await expect.element(page.getByText(POST.body)).not.toBeInTheDocument()
})

test('권한 안내 뒤에 401 이 오면 로그인 버튼으로 바뀐다', async () => {
  detailReply = new ApiError('권한이 없습니다.', 403)
  const client = cachedClient()
  await renderPost('page', { client })
  await expect.element(page.getByText('볼 수 있는 권한이 없어요.')).toBeVisible()

  detailReply = new ApiError('로그인이 필요합니다.', 401)
  await refetchDetail(client)
  await expect.element(page.getByText('로그인이 필요해요.')).toBeVisible()
  await expect.element(page.getByRole('link', { name: /로그인하기/ })).toBeVisible()
})

test('일시 실패(500)는 보이던 글을 그대로 두고 위에 작게 알린다', async () => {
  detailReply = new ApiError('서버 오류', 500)
  await renderPost('page')

  await expect.element(page.getByText('최신 정보를 불러오지 못했어요.')).toBeVisible()
  await expect.element(page.getByText(POST.body)).toBeVisible()
})
