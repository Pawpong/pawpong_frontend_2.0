import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import '@/features/care-map/ui/care-map.css'
import { SettingsContent } from '@/app/(main)/(narrow)/settings/_ui/SettingsContent'
import { PostDetailDialog } from '@/app/(main)/(page)/community/_ui/PostDetailDialog'
import { communityQueries } from '@/entities/community'
import type { CarePlace } from '@/entities/care-place'
import { CareDirectionsDialog } from '@/features/care-map/ui/CareDirectionsDialog'
import { SupportInquiryModal } from '@/features/inquiry'
import { ApiError, apiClient } from '@/shared/api'
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle } from '@/shared/ui'
import type { CommunityPostDetail } from '@/shared/types'
import { NativeTabSync } from '@/widgets/bottom-nav/ui/NativeTabSync'

// 앱은 하단 탭 바를 웹뷰 위에 그린다. 탭 바가 보이는 화면에서 바닥에 붙거나 화면 높이를 다 쓰는 창·알림은
// 아래쪽이 탭 바 뒤에 가려 누를 수 없었다 — 공통 대화상자(#834), 설정 알림·길찾기·AI 문의·마이홈 게시글 상세(#840)

const root = document.documentElement

beforeEach(() => {
  // iPhone 홈 표시줄 높이 — 탭 바가 덮는 높이(--bottom-nav-space)에 더해진다
  root.style.setProperty('--pawpong-native-bottom', '34px')
  vi.spyOn(apiClient, 'get').mockRejectedValue(new ApiError('서버 오류', 500))
})

afterEach(async () => {
  await page.viewport(390, 844)
  vi.restoreAllMocks()
  root.style.removeProperty('--pawpong-native-bottom')
  delete root.dataset.nativeTabs
  delete root.dataset.nativeTabsShown
  window.history.replaceState(null, '', '/')
})

/** 탭 바가 덮기 시작하는 높이 */
const tabBarTop = () => {
  const probe = document.createElement('div')
  probe.style.height = 'var(--bottom-nav-space)'
  document.body.append(probe)
  const space = probe.getBoundingClientRect().height
  probe.remove()
  return window.innerHeight - space
}

const withClient = (children: ReactNode, client = new QueryClient()) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
)

test('앱 탭 바가 보이는 화면에서만 탭 바 표시를 붙이고, 상세·탭 없는 화면에서는 뗀다', async () => {
  root.dataset.nativeTabs = ''
  vi.stubGlobal('ReactNativeWebView', { postMessage: () => {} })
  window.history.replaceState(null, '', '/settings')
  const screen = await render(withClient(<NativeTabSync />))
  expect(root.dataset.nativeTabsShown).toBe('')

  window.history.replaceState(null, '', '/adoption/123')
  await screen.rerender(withClient(<NativeTabSync />))
  expect(root.dataset.nativeTabsShown).toBeUndefined()
  vi.unstubAllGlobals()
})

test('설정 화면 알림은 탭 바 위에 뜬다', async () => {
  root.dataset.nativeTabsShown = ''
  vi.spyOn(apiClient, 'delete').mockRejectedValue(new ApiError('탈퇴를 처리하지 못했어요.', 500))
  await render(withClient(<SettingsContent userRole="adopter" />))

  await page.getByRole('button', { name: '탈퇴하기' }).click()
  await page.getByRole('button', { name: '계정 탈퇴' }).click()
  const alert = page.getByText('탈퇴를 처리하지 못했어요.')
  await expect.element(alert).toBeVisible()
  expect(alert.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(tabBarTop())
})

const PLACE: CarePlace = {
  id: 'p1',
  name: '포퐁 동물병원',
  kind: 'hospital',
  category: '동물병원',
  address: '서울 중구 세종대로 110',
  roadAddress: '서울 중구 세종대로 110',
  phone: null,
  latitude: 37.5665,
  longitude: 126.978,
  distanceMeters: null,
  placeUrl: 'https://place.map.kakao.com/1',
  directionsUrl: null,
  referral: null,
}

test('돌봄 지도 길찾기 선택 창의 마지막 지도 앱까지 탭 바 위에서 누를 수 있다', async () => {
  root.dataset.nativeTabsShown = ''
  await render(<CareDirectionsDialog place={PLACE} />)
  await page.getByRole('button', { name: '길찾기' }).click()

  const dialog = page.getByRole('dialog').element()
  expect(dialog.getBoundingClientRect().top).toBeGreaterThanOrEqual(0)
  expect(dialog.getBoundingClientRect().bottom).toBeLessThanOrEqual(tabBarTop())
})

test('전체 메뉴의 AI 문의 시트는 입력창이 탭 바 위에 있고, 입력하는 동안(탭 바가 내려감)은 바닥까지 쓴다', async () => {
  root.dataset.nativeTabsShown = ''
  await render(
    <SupportInquiryModal audience="adopter" open onOpenChange={() => {}} presentation="sheet" />,
  )
  const input = page.getByRole('textbox', { name: '이용 방법 메시지' })
  const dialog = page.getByRole('dialog').element()
  expect(input.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(tabBarTop())
  expect(dialog.getBoundingClientRect().top).toBeGreaterThanOrEqual(0)

  await userEvent.click(input)
  expect(dialog.getBoundingClientRect().bottom).toBeCloseTo(window.innerHeight, 0)
})

test('FAQ 의 AI 문의 창도 탭 바 위에 들어온다', async () => {
  root.dataset.nativeTabsShown = ''
  await render(<SupportInquiryModal audience="adopter" open onOpenChange={() => {}} />)
  const dialog = page.getByRole('dialog').element()
  expect(dialog.getBoundingClientRect().top).toBeGreaterThanOrEqual(0)
  expect(dialog.getBoundingClientRect().bottom).toBeLessThanOrEqual(tabBarTop())
})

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

/** 한 번 열려 캐시에 남은 글 — 서버를 부르지 않고 상세를 그린다 */
const cachedPostClient = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  client.setQueryData(communityQueries.detail('p1').queryKey, POST)
  return client
}

test('마이홈 게시글 상세의 댓글 입력창이 작은 폰에서도 탭 바 위에 있다', async () => {
  // iPhone SE — 홈 표시줄이 없어 창 안쪽 아래 여백이 없고, 화면이 짧아 창이 바닥 가까이까지 내려온다
  await page.viewport(375, 667)
  root.style.setProperty('--pawpong-native-bottom', '0px')
  root.dataset.nativeTabsShown = ''
  await render(
    withClient(<PostDetailDialog postId="p1" onOpenChange={() => {}} />, cachedPostClient()),
  )

  const input = page.getByRole('textbox', { name: /댓글 입력/ })
  await expect.element(input).toBeVisible()
  expect(input.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(tabBarTop())
  expect(page.getByRole('dialog').element().getBoundingClientRect().top).toBeGreaterThanOrEqual(0)
})

test('탭 바가 없는 웹에서는 게시글 상세가 예전처럼 화면 가운데 그대로 놓인다', async () => {
  await render(
    withClient(<PostDetailDialog postId="p1" onOpenChange={() => {}} />, cachedPostClient()),
  )

  const rect = page.getByRole('dialog').element().getBoundingClientRect()
  expect(rect.top + rect.height / 2).toBeCloseTo(window.innerHeight / 2, 0)
  expect(rect.height).toBeCloseTo(Math.min(44 * 16, window.innerHeight - 32), 0)
})

// 공통 대화상자 — AI 보관함 사진 크게 보기처럼 화면보다 긴 내용 (#834)
const renderTallDialog = () =>
  render(
    <Dialog open>
      <DialogContent>
        <DialogTitle>말랑 스티커</DialogTitle>
        <DialogDescription>12월 21일 오후 09:23에 만들었어요</DialogDescription>
        {/* 테스트 화면(390×844)보다 긴 내용 — 사진·비교 선택·버튼 묶음이 쌓인 보관함 대화상자 */}
        <div className="h-[52rem] bg-point-50" />
        <Button>커뮤니티에 올리기</Button>
      </DialogContent>
    </Dialog>,
  )

test('앱 탭 바가 있으면 긴 대화상자도 탭 바 위에 놓이고, 마지막 버튼을 스크롤해 탭 바 위에서 누를 수 있다', async () => {
  root.dataset.nativeTabs = ''
  await renderTallDialog()

  const dialog = page.getByRole('dialog').element()
  const limit = tabBarTop()
  expect(dialog.getBoundingClientRect().top).toBeGreaterThanOrEqual(0)
  expect(dialog.getBoundingClientRect().bottom).toBeLessThanOrEqual(limit)

  const button = page.getByRole('button', { name: '커뮤니티에 올리기' })
  button.element().scrollIntoView({ block: 'nearest' })
  expect(button.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(limit)
})

test('웹에서도 화면보다 긴 대화상자는 화면 안에 들어오고 안에서 스크롤된다', async () => {
  await renderTallDialog()

  const rect = page.getByRole('dialog').element().getBoundingClientRect()
  expect(rect.top).toBeGreaterThanOrEqual(0)
  expect(rect.bottom).toBeLessThanOrEqual(window.innerHeight)
})
