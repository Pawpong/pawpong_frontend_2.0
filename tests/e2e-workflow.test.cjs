const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')

// 배포 E2E 가 운영 반영을 막는 검사라, 브라우저 이미지와 설치된 Playwright 버전이 어긋나면 모든 운영 배포가 멈춘다.
test('배포 E2E 컨테이너는 설치된 Playwright 와 같은 버전이다', () => {
  const workflow = fs.readFileSync('.github/workflows/e2e.yml', 'utf8')
  const { version } = require('@playwright/test/package.json')
  assert.match(
    workflow,
    new RegExp(`mcr\\.microsoft\\.com/playwright:v${version.replace(/\./g, '\\.')}-`),
  )
})

// 저장소가 공개라 실패 기록(test-results/)을 누구나 받을 수 있다. trace 에는 입력한 비밀번호가 그대로 담긴다.
test('심사용 계정 비밀번호를 넣는 E2E 는 trace 를 남기지 않는다', () => {
  for (const file of fs.readdirSync('e2e').filter((name) => name.endsWith('.ts'))) {
    const code = fs.readFileSync(`e2e/${file}`, 'utf8')
    if (code.includes('E2E_REVIEW_PASSWORD'))
      assert.match(code, /test\.use\(\{ trace: 'off' \}\)/, file)
  }
})
