const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const config = JSON.parse(fs.readFileSync('vercel.json', 'utf8'))

// Vercel 한도가 차서 pawpong.kr·dev.pawpong.kr 은 집 서버가 배포한다 (.github/workflows/deploy-home.yml).
// Vercel 이 다시 빌드를 시작하면 한도만 쓰고 도메인에는 반영되지 않는다.
test('Vercel 자동 배포는 모든 브랜치에서 꺼져 있음', () => {
  assert.equal(config.git.deploymentEnabled, false)
})

test('배포 한도를 소비하는 사후 빌드 건너뛰기를 차단 정책으로 사용하지 않음', () => {
  assert.equal(config.ignoreCommand, undefined)
})
