import { expect, type Page } from '@playwright/test'

/**
 * 병원 카드로 들어온 글쓰기가 막히지 않는지 본다 (#703 — 안 보이는 병원 이름 칸 때문에 글을 못 올렸다).
 * 로그인한 page 를 받는다. 저장 요청은 보내지 않고 끊으므로 글이 생기지 않는다.
 * 실제로 저장되더라도 공개되지 않게 작성하기가 아니라 임시저장을 누른다.
 */
export const expectClinicWriteWorks = async (page: Page) => {
  // 운영 설정을 끄거나 주제를 바꿔도 배포가 막히지 않게 고정한다
  await page.route('**/api/community/experience/config', (route) =>
    route.fulfill({
      json: {
        enabled: true,
        aiEnabled: false,
        aiNotice: '',
        topics: [{ key: 'clinic', label: '병원 방문·진료 경험' }],
      },
    }),
  )
  const saves: { status?: string; experience?: Record<string, unknown> }[] = []
  await page.route(/\/community\/posts(\?|$)/, (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    saves.push(route.request().postDataJSON())
    return route.abort()
  })

  await page.goto('/community/write?experience=clinic')
  await expect(page.getByLabel(/^병원 이름\s*필수/)).toBeVisible()

  // 병원 기록은 안 적어도 올릴 수 있다
  await page.getByLabel('이야기 내용').fill('E2E 확인 — 저장되지 않는 글')
  await expect(page.getByRole('button', { name: '작성하기' })).toBeEnabled()
  await page.getByRole('button', { name: '임시저장' }).click()

  await expect.poll(() => saves.length).toBeGreaterThan(0)
  expect(saves[0].status).toBe('draft')
  expect(saves[0].experience).toMatchObject({ topics: ['clinic'] })
  expect(saves[0].experience).not.toHaveProperty('clinic')
}
