const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTypescript } = require('./helpers/load-typescript.cjs')

// 신청 주소로 바로 들어왔을 때 신청서 대신 보여 줄 사유 — 상세 화면의 신청 버튼과 같은 순서·문구 (#776)
const { blockOf } = loadTypescript('src/app/(main)/(page)/adoption/[id]/apply/_lib/applyBlock.ts')
const detail = (status, myApplicationId) => ({ listingId: 'p1', status, myApplicationId })

test('같은 개체에 이미 신청했으면 예약 중·분양 완료여도 내 신청서로 보낸다', () => {
  for (const status of ['available', 'reserved', 'adopted'])
    assert.deepEqual(blockOf(detail(status, 'a9')), {
      message: '이미 신청한 개체예요.',
      href: '/activity/applications/a9',
      label: '내 신청서 보기',
    })
})

test('분양 완료·예약 중이면 이유와 분양글로 돌아갈 링크', () => {
  const back = { href: '/adoption/p1', label: '분양글로 돌아가기' }
  assert.deepEqual(blockOf(detail('adopted')), { message: '분양이 완료된 개체예요.', ...back })
  assert.deepEqual(blockOf(detail('reserved')), { message: '예약 중인 개체예요.', ...back })
})

test('신청 가능이거나 처음 보는 상태면 막지 않는다', () => {
  for (const status of ['available', 'paused', 'toString', '__proto__'])
    assert.equal(blockOf(detail(status)), null)
})
