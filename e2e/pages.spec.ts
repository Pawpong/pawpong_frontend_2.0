import { expect, test, type Page } from '@playwright/test'

// 배포된 화면이 열리자마자 깨지지 않는지 본다. 데이터 내용은 보지 않는다 (dev·운영 데이터가 달라도 같은 결과).
const PAGES = [
  '/',
  '/explore?type=adoption',
  '/explore?type=breeder',
  '/explore?type=wanted',
  '/community',
  '/hall-of-fame',
  '/faq',
  '/notices',
  '/about',
  '/playground',
  '/login',
]

// 잡히지 않은 스크립트 오류와 hydration 오류만 실패로 본다.
// 비로그인 401·외부 이미지 실패 같은 콘솔 경고는 정상 흐름에서도 나온다.
const collectErrors = (page: Page) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' && /hydrat|Minified React error/i.test(message.text()))
      errors.push(message.text())
  })
  return errors
}

for (const path of PAGES) {
  test(`${path} 이 오류 없이 열린다`, async ({ page, baseURL }) => {
    const errors = collectErrors(page)
    const response = await page.goto(path)
    expect(response?.status()).toBeLessThan(400)
    // Vercel 배포 보호에 걸리면 vercel.com 로그인 화면(200)으로 넘어간다 — 그 화면을 통과로 보지 않는다
    expect(new URL(page.url()).origin).toBe(new URL(baseURL as string).origin)
    await expect(page.locator('body')).not.toBeEmpty()
    // hydration 과 첫 데이터 요청이 끝날 시간
    await page.waitForTimeout(2000)
    // 화면의 대표 제목(h1)은 정확히 하나 — 상단 바 제목이 기본 h1 이라 본문 큰 제목까지 h1 이면 둘이 된다.
    // 폭에 따라 숨긴 제목(display:none)은 세지 않고, 화면 낭독기용 sr-only 제목은 센다
    await expect(page.locator('h1').filter({ visible: true })).toHaveCount(1)
    // 다음 화면으로 가기 전에 확인한다 — 이동으로 끊긴 요청의 오류가 섞이지 않게
    expect(errors).toEqual([])
  })
}

test('로그인이 필요한 화면은 비로그인이면 로그인으로 보낸다', async ({ page }) => {
  for (const path of ['/home', '/chat', '/settings', '/wanted/write', '/wanted/my']) {
    await page.goto(path)
    await page.waitForURL((url) => url.pathname === '/login')
    expect(new URL(page.url()).searchParams.get('returnUrl')).toBe(path)
  }
})
