const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTypescript } = require('./helpers/load-typescript.cjs')

const unwrap = loadTypescript('src/shared/api/unwrap.ts')
const { classifyLoadError, loadErrorView, hidesLoadedContent } = loadTypescript(
  'src/shared/api/loadError.ts',
  { './unwrap': unwrap },
)
const api = (status) => new unwrap.ApiError('응답', status)

test('조회 실패를 응답 상태로만 나눈다 — 없음 여부는 정하지 않음', () => {
  assert.equal(classifyLoadError(api(404)), 'notFound')
  assert.equal(classifyLoadError(api(400)), 'badRequest')
  assert.equal(classifyLoadError(api(401)), 'auth')
  assert.equal(classifyLoadError(api(403)), 'forbidden')
  assert.equal(classifyLoadError(api(429)), 'busy')
  assert.equal(classifyLoadError(api(500)), 'failed')
  assert.equal(classifyLoadError(api(undefined)), 'failed') // 네트워크
  assert.equal(classifyLoadError(new Error('렌더')), 'failed')
})

test('없음은 화면이 API 별로 정한다 — 400 은 그 API 가 없음으로 쓸 때만 gone', () => {
  // 글·분양·브리더는 400 이 없음, 입양자 프로필은 404 만 없음
  assert.equal(loadErrorView(api(400), ['badRequest', 'notFound']), 'gone')
  assert.equal(loadErrorView(api(400), ['notFound']), 'failed')
  assert.equal(loadErrorView(api(404), ['notFound']), 'gone')
  assert.equal(loadErrorView(api(403), ['notFound']), 'forbidden')
  assert.equal(loadErrorView(api(401), ['notFound']), 'auth')
  assert.equal(loadErrorView(api(429), ['notFound']), 'busy')
  assert.equal(loadErrorView(api(503), ['badRequest', 'notFound']), 'failed')
})

test('보이던 본문은 없음·권한 없음일 때만 내린다 — 일시 실패·세션 문제는 그대로', () => {
  assert.equal(hidesLoadedContent('gone'), true)
  assert.equal(hidesLoadedContent('forbidden'), true)
  for (const view of ['failed', 'busy', 'auth', null])
    assert.equal(hidesLoadedContent(view), false, view)
})
