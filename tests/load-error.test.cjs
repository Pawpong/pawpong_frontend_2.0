const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTypescript } = require('./helpers/load-typescript.cjs')

const unwrap = loadTypescript('src/shared/api/unwrap.ts')
const { classifyLoadError, toUnavailable, readLoadResult } = loadTypescript(
  'src/shared/api/loadError.ts',
  { './unwrap': unwrap },
)
const api = (status) => new unwrap.ApiError('응답', status)
const GONE = { kind: 'unavailable', view: 'gone' }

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

test('상세 쿼리는 그 API 의 없음·403·401 을 값으로 바꾸고, 잠깐일 수 있는 실패는 던진다', () => {
  // 글·분양·브리더는 400 이 없음, 입양자 프로필은 404 만 없음
  assert.deepEqual(toUnavailable(['badRequest', 'notFound'])(api(400)), GONE)
  assert.deepEqual(toUnavailable(['notFound'])(api(404)), GONE)
  assert.deepEqual(toUnavailable(['notFound'])(api(403)), {
    kind: 'unavailable',
    view: 'forbidden',
  })
  assert.deepEqual(toUnavailable(['notFound'])(api(401)), { kind: 'unavailable', view: 'auth' })
  for (const status of [400, 429, 500, undefined]) {
    const error = api(status)
    assert.throws(
      () => toUnavailable(['notFound'])(error),
      (thrown) => thrown === error,
    )
  }
})

test('없음 값·401 은 캐시에 예전 본문이 있어도 내리고, 일시 실패는 본문을 둔다', () => {
  const post = { postId: 'p1' }
  // 없음 값은 다음 응답이 500 이어도 그대로 — 예전 본문이 되살아나지 않는다
  assert.deepEqual(readLoadResult(GONE, null), { content: undefined, view: 'gone' })
  assert.deepEqual(readLoadResult(GONE, api(500)), { content: undefined, view: 'gone' })
  const AUTH = { kind: 'unavailable', view: 'auth' }
  assert.deepEqual(readLoadResult(AUTH, api(500)), { content: undefined, view: 'auth' })
  assert.deepEqual(readLoadResult(post, api(401)), { content: undefined, view: 'auth' })
  assert.deepEqual(readLoadResult(post, api(500)), { content: post, view: 'failed' })
  assert.deepEqual(readLoadResult(post, api(429)), { content: post, view: 'busy' })
  assert.deepEqual(readLoadResult(post, null), { content: post, view: null })
  assert.deepEqual(readLoadResult(undefined, null), { content: undefined, view: null })
})
