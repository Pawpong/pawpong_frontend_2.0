import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

// 페이지 틀 바로 아래의 화면 낭독기용 제목은 1px 로 남아 가로로 넘치지 않는다 (#762 — 커뮤니티 PC 제목이 틀 규칙에
// width 를 빼앗겨 화면 폭만큼 넓어지며 1024px 부터 가로 스크롤이 생겼다)
test('페이지 틀 안의 숨김 제목이 넓어져 가로 스크롤을 만들지 않는다', async () => {
  await page.viewport(1440, 900)
  const screen = await render(
    <div className="page-frame">
      <h1 className="sr-only">커뮤니티</h1>
      <p>본문</p>
    </div>,
  )

  const heading = screen.getByRole('heading', { level: 1, name: '커뮤니티' })
  await expect.element(heading).toBeInTheDocument()
  expect(heading.element().getBoundingClientRect().width).toBeLessThanOrEqual(1)
  expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
  // 다른 직계 자식은 지금처럼 틀 폭을 채운다
  expect(screen.getByText('본문').element().getBoundingClientRect().width).toBeGreaterThan(1)
})
