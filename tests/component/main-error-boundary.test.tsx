import { afterEach, expect, test, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import MainError from '@/app/(main)/error'

// (main) 화면 오류 경계 — 레이아웃의 <main> 안에 본문으로 들어가고, 다시 시도는 Next retry() 를 부른다 (#764)

afterEach(() => {
  vi.restoreAllMocks()
})

const renderInLayout = (error: Error, retry: () => void) =>
  render(
    // (main)/layout.tsx 의 본문 틀과 같은 모양
    <main className="flex min-h-[calc(100dvh-var(--header-h))] flex-1 flex-col">
      <MainError error={error} retry={retry} />
    </main>,
  )

test('레이아웃 본문 안에 <main> 을 하나 더 만들지 않고 본문 높이를 채운다', async () => {
  await renderInLayout(new Error('렌더 오류'), () => {})

  await expect.element(page.getByRole('heading', { name: '문제가 생겼어요' })).toBeVisible()
  expect(document.querySelectorAll('main')).toHaveLength(1)
  // 위쪽 작은 꼬리표("잠시 쉬어갈게요")는 두지 않는다 — 제목 하나로 알린다
  expect(document.body.textContent).not.toContain('잠시 쉬어갈게요')
  const box = page.getByRole('heading', { name: '문제가 생겼어요' }).element().closest('section')
    ?.parentElement as HTMLElement
  expect(box.tagName).toBe('DIV')
  expect(box.getBoundingClientRect().height).toBeGreaterThan(window.innerHeight / 2)
})

test('다시 시도는 retry() 를 부른다 (서버 내용을 다시 가져와 그림)', async () => {
  const retry = vi.fn()
  await renderInLayout(new Error('서버 렌더 오류'), retry)

  await page.getByRole('button', { name: /다시 시도/ }).click()
  expect(retry).toHaveBeenCalledTimes(1)
})

test('배포가 바뀌어 화면 파일을 못 받은 오류는 새로 불러오기로 안내한다', async () => {
  const chunk = Object.assign(new Error('Loading chunk 123 failed'), { name: 'ChunkLoadError' })
  await renderInLayout(chunk, () => {})

  await expect.element(page.getByRole('button', { name: '페이지 새로 불러오기' })).toBeVisible()
})

test('다시 시도와 홈으로 가기는 같은 크기 — 위계는 색으로만 나눈다', async () => {
  for (const width of [390, 1440]) {
    await page.viewport(width, 900)
    const screen = await renderInLayout(new Error('렌더 오류'), () => {})
    const retry = screen
      .getByRole('button', { name: '다시 시도' })
      .element()
      .getBoundingClientRect()
    const home = screen
      .getByRole('button', { name: '홈으로 가기' })
      .element()
      .getBoundingClientRect()
    expect(retry.height, `${width}`).toBe(home.height)
    expect(retry.width, `${width}`).toBe(home.width)
    screen.unmount()
  }
})
