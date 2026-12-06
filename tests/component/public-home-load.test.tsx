import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { UserHomeRouter } from '@/app/(main)/home/[userId]/_ui/UserHomeRouter'
import { ApiError, apiClient, type Unavailable } from '@/shared/api'
import { adopterQueries } from '@/entities/adopter'
import { breederQueries } from '@/entities/breeder'
import type { BreederPublicProfile } from '@/shared/types'

// 공개 홈은 입양자로 먼저 찾고, '입양자 아님'(400·404)이면 브리더로 찾는다 (#766).
// 다른 오류(403·429·5xx)는 브리더로 오판하지 않고, 둘 다 없을 때만 '찾을 수 없는 홈'이다.
// 보던 홈이 없어졌으면 캐시에 프로필이 남아 있어도 내린다.

const BREEDER: BreederPublicProfile = {
  breederId: 'u1',
  nickname: '행복브리더',
  bio: '',
  bpm: 0,
  followerCount: 0,
  followingCount: 0,
  plan: 'basic',
  businessLocation: { city: '서울특별시', district: '강남구' },
  representativePhotos: [],
  isFavorited: false,
  isFollowing: false,
  level: null,
}
const ADOPTER = {
  userId: 'u1',
  nickname: '입양자홈',
  bio: '',
  bpm: 0,
  followerCount: 0,
  followingCount: 0,
  isFollowing: false,
  level: null,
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

type Reply = { status: number } | { data: unknown }
let replies: { adopter: Reply; breeder: Reply }
let requested: string[] = []

beforeEach(() => {
  requested = []
  vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
    requested.push(url)
    const reply = url.includes('/profile/users/')
      ? replies.adopter
      : url.includes('/profile/breeders/')
        ? replies.breeder
        : { data: EMPTY_PAGE }
    if ('status' in reply) throw new ApiError('응답', reply.status)
    return { data: { success: true, data: reply.data } }
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

const renderHome = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <UserHomeRouter userId="u1" />
    </QueryClientProvider>,
  )
const breederRequested = () => requested.some((url) => url.includes('/profile/breeders/'))

test('정상 브리더 홈 — 입양자 조회가 400 이어도 브리더로 찾아 홈이 열린다', async () => {
  replies = { adopter: { status: 400 }, breeder: { data: BREEDER } }
  await renderHome()

  await expect.element(page.getByText('행복브리더').first()).toBeVisible()
  await expect.element(page.getByText('찾을 수 없는 홈이에요.')).not.toBeInTheDocument()
})

test('입양자도 브리더도 없으면(404 → 400) 찾을 수 없는 홈 — 다시 시도 없이 탐색으로', async () => {
  replies = { adopter: { status: 404 }, breeder: { status: 400 } }
  await renderHome()

  await expect.element(page.getByText('찾을 수 없는 홈이에요.')).toBeVisible()
  await expect
    .element(page.getByRole('link', { name: /탐색으로 가기/ }))
    .toHaveAttribute('href', '/explore')
  await expect.element(page.getByRole('button', { name: '다시 시도' })).not.toBeInTheDocument()
})

test('브리더 조회가 500 이면 없는 홈이 아니라 다시 시도', async () => {
  replies = { adopter: { status: 400 }, breeder: { status: 500 } }
  await renderHome()

  await expect.element(page.getByText('프로필을 불러오지 못했어요.')).toBeVisible()
  await expect.element(page.getByRole('button', { name: '다시 시도' })).toBeVisible()
})

test('입양자 조회 403 은 브리더로 넘어가지 않고 권한 안내', async () => {
  replies = { adopter: { status: 403 }, breeder: { data: BREEDER } }
  await renderHome()

  await expect.element(page.getByText('볼 수 있는 권한이 없어요.')).toBeVisible()
  expect(breederRequested()).toBe(false)
})

test('입양자 조회 429 는 브리더로 넘어가지 않고 잠시 후 다시 시도', async () => {
  replies = { adopter: { status: 429 }, breeder: { data: BREEDER } }
  await renderHome()

  await expect.element(page.getByText('요청이 많아요. 잠시 후 다시 시도해 주세요.')).toBeVisible()
  await expect.element(page.getByRole('button', { name: '다시 시도' })).toBeVisible()
  expect(breederRequested()).toBe(false)
})

test('이미 열린 입양자 홈이 다시 받을 때 404 면 브리더로 넘기지 않고 찾을 수 없는 홈', async () => {
  replies = { adopter: { status: 404 }, breeder: { status: 500 } }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  // 한 번 열려 캐시에 남은 입양자 프로필
  client.setQueryData(adopterQueries.publicProfile('u1').queryKey, ADOPTER)
  await render(
    <QueryClientProvider client={client}>
      <UserHomeRouter userId="u1" />
    </QueryClientProvider>,
  )

  await expect.element(page.getByText('찾을 수 없는 홈이에요.')).toBeVisible()
  await expect.element(page.getByText('입양자홈').first()).not.toBeInTheDocument()
  expect(breederRequested()).toBe(false)
})

test('없어진 입양자 홈을 닫았다 다시 열어도 브리더로 넘기지 않음', async () => {
  replies = { adopter: { status: 404 }, breeder: { status: 500 } }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(adopterQueries.publicProfile('u1').queryKey, ADOPTER)
  const renderRouter = () =>
    render(
      <QueryClientProvider client={client}>
        <UserHomeRouter userId="u1" />
      </QueryClientProvider>,
    )
  const first = await renderRouter()
  await expect.element(page.getByText('찾을 수 없는 홈이에요.')).toBeVisible()
  await first.unmount()

  await renderRouter()
  await expect.element(page.getByText('찾을 수 없는 홈이에요.')).toBeVisible()
  expect(breederRequested()).toBe(false)
})

test('이미 열린 브리더 홈이 다시 받을 때 403 이면 입양자로 넘기지 않고 권한 안내', async () => {
  replies = { adopter: { status: 429 }, breeder: { status: 403 } }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  // 한 번 열려 캐시에 남은 브리더 프로필
  client.setQueryData(breederQueries.publicProfile('u1').queryKey, BREEDER)
  await render(
    <QueryClientProvider client={client}>
      <UserHomeRouter userId="u1" />
    </QueryClientProvider>,
  )

  await expect.element(page.getByText('볼 수 있는 권한이 없어요.')).toBeVisible()
  expect(requested.some((url) => url.includes('/profile/users/'))).toBe(false)
})

test('서버가 없다고 확인한 브리더 값이 캐시에 있어도 입양자 홈은 입양자로 열린다', async () => {
  replies = { adopter: { data: ADOPTER }, breeder: { status: 400 } }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const gone: Unavailable = { kind: 'unavailable', view: 'gone' }
  client.setQueryData(breederQueries.publicProfile('u1').queryKey, gone)
  await render(
    <QueryClientProvider client={client}>
      <UserHomeRouter userId="u1" />
    </QueryClientProvider>,
  )

  await expect.element(page.getByText('입양자홈').first()).toBeVisible()
  await expect.element(page.getByText('찾을 수 없는 홈이에요.')).not.toBeInTheDocument()
})
