import { expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { EncyclopediaBook } from '../../src/app/(main)/(page)/encyclopedia/_ui/EncyclopediaBook'

test('표지를 열면 검색과 긴 목차가 나오고 덮은 뒤 다시 열 수 있다', async () => {
  const screen = await render(<EncyclopediaBook />)
  const cover = screen.getByRole('button', { name: '멍냥보감 펼치기' })
  await expect.element(screen.getByRole('searchbox')).not.toBeInTheDocument()
  await cover.click()
  await expect.element(screen.getByRole('heading', { name: '견종 · 묘종 찾아보기' })).toHaveFocus()
  await expect.element(screen.getByRole('button', { name: '골든 리트리버 03' })).toBeVisible()
  await expect.element(screen.getByRole('button', { name: '페르시안 49' })).toBeVisible()
  await expect.element(screen.getByRole('button', { name: '이전 장' })).toBeDisabled()
  await screen.getByRole('button', { name: '책 덮기' }).click()
  await expect.element(cover).toHaveFocus()
  await cover.click()
  await expect.element(screen.getByRole('searchbox')).toBeVisible()
})

test('목차를 누르면 책장을 넘겨 해당 품종으로 이동하고 처음과 끝에서 멈춘다', async () => {
  const screen = await render(<EncyclopediaBook />)
  await screen.getByRole('button', { name: '멍냥보감 펼치기' }).click()
  await screen.getByRole('button', { name: '페르시안 49' }).click()
  await expect.element(screen.getByText('책장을 넘기고 있어요')).toBeVisible()
  await expect.element(screen.getByRole('heading', { name: '페르시안', exact: true })).toHaveFocus()
  await expect.element(screen.getByRole('button', { name: '다음 장' })).toBeDisabled()
  await screen.getByRole('button', { name: '이전 장' }).click()
  await expect
    .element(screen.getByRole('heading', { name: '아메리칸 쇼트헤어', exact: true }))
    .toHaveFocus()
  await screen.getByRole('button', { name: '목차로' }).click()
  await expect.element(screen.getByRole('heading', { name: '견종 · 묘종 찾아보기' })).toHaveFocus()
})

test('띄어쓰기와 영문 대소문자를 무시해 검색하고 결과나 Enter로 펼친다', async () => {
  const screen = await render(<EncyclopediaBook />)
  await screen.getByRole('button', { name: '멍냥보감 펼치기' }).click()
  const search = screen.getByRole('searchbox', { name: '견종·묘종 검색' })
  await search.fill('러시안블루')
  await expect.element(screen.getByText('1개의 이름을 찾았어요')).toBeVisible()
  await screen.getByRole('button', { name: '러시안 블루 31' }).click()
  await expect
    .element(screen.getByRole('heading', { name: '러시안 블루', exact: true }))
    .toHaveFocus()
  await screen.getByRole('button', { name: '목차로' }).click()
  await search.fill('  RAG DOLL ')
  await search.click()
  await userEvent.keyboard('{Enter}')
  await expect.element(screen.getByRole('heading', { name: '랙돌', exact: true })).toHaveFocus()
})

test('검색 결과가 없으면 안내하고 검색어를 지우면 전체 목차를 복원한다', async () => {
  const screen = await render(<EncyclopediaBook />)
  await screen.getByRole('button', { name: '멍냥보감 펼치기' }).click()
  const search = screen.getByRole('searchbox')
  await search.fill('없는품종')
  await expect
    .element(screen.getByText('찾는 이름이 없어요. 다른 이름으로 검색해보세요.'))
    .toBeVisible()
  await expect.element(screen.getByRole('button', { name: '찾기', exact: true })).toBeDisabled()
  await search.fill('')
  await expect.element(screen.getByRole('button', { name: '골든 리트리버 03' })).toBeVisible()
  await expect.element(screen.getByRole('button', { name: '페르시안 49' })).toBeVisible()
})

test('320 너비에서 표지·목차·긴 품종명의 본문이 가로로 넘치지 않는다', async () => {
  await page.viewport(320, 740)
  const screen = await render(
    <div className="page-frame">
      <EncyclopediaBook />
    </div>,
  )
  expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
  await screen.getByRole('button', { name: '멍냥보감 펼치기' }).click()
  await expect.element(screen.getByRole('searchbox')).toBeVisible()
  expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
  await screen.getByRole('button', { name: '브리티시 쇼트헤어 37' }).click()
  await expect
    .element(screen.getByRole('heading', { name: '브리티시 쇼트헤어', exact: true }))
    .toHaveFocus()
  expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
})

test('동작 줄이기 설정에서는 애니메이션 없이 품종을 펼친다', async () => {
  const matchMedia = window.matchMedia.bind(window)
  const preference = vi.spyOn(window, 'matchMedia').mockImplementation((query) => {
    const media = matchMedia(query)
    if (query === '(prefers-reduced-motion: reduce)') {
      Object.defineProperty(media, 'matches', { value: true })
    }
    return media
  })
  try {
    const screen = await render(<EncyclopediaBook />)
    await screen.getByRole('button', { name: '멍냥보감 펼치기' }).click()
    await screen.getByRole('button', { name: '페르시안 49' }).click()
    await expect
      .element(screen.getByRole('heading', { name: '페르시안', exact: true }))
      .toHaveFocus()
    await expect.element(screen.getByText('책장을 넘기고 있어요')).not.toBeInTheDocument()
  } finally {
    preference.mockRestore()
  }
})
