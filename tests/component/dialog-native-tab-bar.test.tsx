import { afterEach, expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle } from '@/shared/ui'

// 앱은 하단 탭 바를 웹뷰 위에 직접 그린다(data-native-tabs). 대화상자가 화면 전체 기준 가운데에 놓이고
// 높이 제한이 없으면 아래쪽 버튼이 탭 바 뒤에 가려 누를 수 없었다 — AI 보관함 사진 크게 보기 (#834)

afterEach(() => {
  delete document.documentElement.dataset.nativeTabs
})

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

/** 탭 바가 덮는 화면 아래쪽 경계 — 웹 쪽 기준값(--bottom-nav-space)과 같다 */
const tabBarTop = () => {
  const probe = document.createElement('div')
  probe.style.height = 'var(--bottom-nav-space)'
  document.body.append(probe)
  const space = probe.getBoundingClientRect().height
  probe.remove()
  return window.innerHeight - space
}

test('앱 탭 바가 있으면 긴 대화상자도 탭 바 위에 놓이고, 마지막 버튼을 스크롤해 탭 바 위에서 누를 수 있다', async () => {
  document.documentElement.dataset.nativeTabs = ''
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
