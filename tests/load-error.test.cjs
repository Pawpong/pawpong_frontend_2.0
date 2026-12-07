const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTypescript } = require('./helpers/load-typescript.cjs')

const unwrap = loadTypescript('src/shared/api/unwrap.ts')
const { toUnavailable, readLoadResult } = loadTypescript('src/shared/api/loadError.ts', {
  './unwrap': unwrap,
})
const api = (status) => new unwrap.ApiError('응답', status)
const GONE = { kind: 'unavailable', view: 'gone' }
const AUTH = { kind: 'unavailable', view: 'auth' }

test('상세 쿼리는 그 API 의 없음·403·401 을 값으로 바꾸고, 잠깐일 수 있는 실패는 던진다', () => {
  // 글·분양·브리더는 400 이 없음, 입양자 프로필은 404 만 없음
  assert.deepEqual(toUnavailable([400, 404])(api(400)), GONE)
  assert.deepEqual(toUnavailable([404])(api(404)), GONE)
  assert.deepEqual(toUnavailable([404])(api(403)), GONE)
  assert.deepEqual(toUnavailable([404])(api(401)), AUTH)
  for (const error of [api(400), api(429), api(500), api(undefined), new Error('렌더')]) {
    assert.throws(
      () => toUnavailable([404])(error),
      (thrown) => thrown === error,
    )
  }
})

test('볼 수 없음 값은 다음 오류에도 본문을 내리고, 잠깐 실패는 보이던 본문을 둔다', () => {
  const post = { postId: 'p1' }
  assert.deepEqual(readLoadResult(GONE, api(500)), { content: undefined, view: 'gone' })
  assert.deepEqual(readLoadResult(AUTH, api(500)), { content: undefined, view: 'auth' })
  assert.deepEqual(readLoadResult(post, api(500)), { content: post, view: 'failed' })
  assert.deepEqual(readLoadResult(post, null), { content: post, view: null })
  assert.deepEqual(readLoadResult(undefined, null), { content: undefined, view: null })
})
