import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { EncyclopediaBook } from '../../src/app/(main)/(page)/encyclopedia/_ui/EncyclopediaBook'

test('목차와 이전·다음 장으로 본문을 읽고 첫 장과 마지막 장에서 멈춘다', async () => {
  const screen = await render(<EncyclopediaBook />)
  const previous = screen.getByRole('button', { name: '이전 장' })
  const next = screen.getByRole('button', { name: '다음 장' })
  await expect.element(previous).toBeDisabled()
  await next.click()
  await expect
    .element(screen.getByRole('heading', { name: '너의 세상이 조금 더 궁금해.' }))
    .toBeVisible()
  await screen.getByRole('button', { name: '고양이 알아보기 03' }).click()
  const title = screen.getByRole('heading', { name: '너의 속도로, 우리의 사이로.' })
  await expect.element(title).toBeVisible()
  await expect.element(title).toHaveFocus()
  await next.click()
  await expect.element(next).toBeDisabled()
  await previous.click()
  await expect.element(title).toBeVisible()
})

test('책 스타일을 바꿔도 읽던 본문과 선택한 목차를 유지한다', async () => {
  const screen = await render(<EncyclopediaBook />)
  await screen.getByRole('button', { name: '고양이 알아보기 03' }).click()
  for (const name of ['전통 보감', '관찰 노트', '양장 사전']) {
    const style = screen.getByRole('button', { name, exact: true })
    await style.click()
    await expect.element(style).toHaveAttribute('aria-pressed', 'true')
    await expect
      .element(screen.getByRole('heading', { name: '너의 속도로, 우리의 사이로.' }))
      .toBeVisible()
    await expect
      .element(screen.getByRole('button', { name: '고양이 알아보기 03' }))
      .toHaveAttribute('aria-current', 'page')
  }
})

test('좁은 모바일에서도 책 본문과 목차가 가로로 넘치지 않는다', async () => {
  await page.viewport(320, 740)
  const screen = await render(
    <div className="page-frame">
      <EncyclopediaBook />
    </div>,
  )
  for (const name of ['양장 사전', '전통 보감', '관찰 노트']) {
    await screen.getByRole('button', { name, exact: true }).click()
    expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
    await expect.element(screen.getByRole('heading', { level: 1, name: '멍냥보감' })).toBeVisible()
  }
})
