import { beforeEach, expect, test, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { LoginScene } from '@/app/login/_ui/LoginScene'
import { navigation } from './stubs/navigation'

// 앱 심사자는 앱 아이콘을 다섯 번 눌러야만 심사용 로그인에 들어간다 (#720). 막히면 심사가 반려된다.

const REVIEW_HREF = '/login/review?returnUrl=%2Fhome'
const icon = () => page.getByRole('img', { name: '포퐁 앱 아이콘' })

beforeEach(() => {
  navigation.pushed.length = 0
})

test('앱 아이콘을 이어서 다섯 번 누르면 심사용 로그인으로 간다', async () => {
  await render(<LoginScene reviewHref={REVIEW_HREF} />)

  for (let tap = 0; tap < 4; tap += 1) await icon().click()
  expect(navigation.pushed).toEqual([])

  await icon().click()
  expect(navigation.pushed).toEqual([REVIEW_HREF])
})

test('사이가 1초 넘게 벌어지면 처음부터 다시 센다', async () => {
  const now = vi.spyOn(Date, 'now').mockReturnValue(0)
  await render(<LoginScene reviewHref={REVIEW_HREF} />)

  for (let tap = 0; tap < 4; tap += 1) await icon().click()
  now.mockReturnValue(1001)
  await icon().click()
  now.mockRestore()

  expect(navigation.pushed).toEqual([])
})
