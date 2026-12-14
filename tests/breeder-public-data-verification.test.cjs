const assert = require('node:assert/strict')
const path = require('node:path')
const { test } = require('node:test')
const { loadTypescript } = require('./helpers/load-typescript.cjs')

const root = path.resolve(__dirname, '..')
const { toDisplayVerificationStatus, toPublicDataVerifySteps } = loadTypescript(
  path.join(root, 'src/entities/breeder/model/publicDataVerification.ts'),
)
const { getSelectedBreederDocuments } = loadTypescript(
  path.join(root, 'src/features/onboarding/model/breederDocuments.ts'),
)
const { documentsSchema } = loadTypescript(
  path.join(root, 'src/features/onboarding/model/schema.ts'),
  {
    './contactVerification': loadTypescript(
      path.join(root, 'src/features/onboarding/model/contactVerification.ts'),
    ),
  },
)

test('가입 직후 서류 없는 pending 은 제출 전으로 보여 번호 인증·서류 제출을 열어 둔다', () => {
  assert.equal(toDisplayVerificationStatus({ status: 'pending' }), 'not_submitted')
  assert.equal(toDisplayVerificationStatus({ status: 'pending', documents: [] }), 'not_submitted')
  assert.equal(
    toDisplayVerificationStatus({ status: 'pending', documents: [{ type: 'id_card', url: '' }] }),
    'pending',
  )
  assert.equal(toDisplayVerificationStatus({ status: 'approved' }), 'approved')
})

test('번호 인증 결과를 허가·대표자·사업자 상태 세 줄로 풀어 쓴다', () => {
  const steps = toPublicDataVerifySteps({
    animalProduction: {
      status: 'active',
      statusName: '영업/정상',
      businessName: '행복 농장',
      permittedAt: '2021-11-04',
    },
    business: { status: 'active', statusName: '계속사업자', identityMatched: false },
    approved: false,
  })
  assert.deepEqual(
    steps.map(({ key, ok }) => [key, ok]),
    [
      ['license', true],
      ['identity', false],
      ['business', true],
    ],
  )
  assert.match(steps[0].message, /행복 농장 · 2021-11-04 허가 · 영업 중/)
  assert.match(steps[1].message, /맞지 않아요/)
})

test('번호 인증 결과에서 허가번호가 없거나 공공데이터가 안 되면 그대로 알린다', () => {
  const [license, identity, business] = toPublicDataVerifySteps({
    animalProduction: {
      status: 'not_found',
      statusName: null,
      businessName: null,
      permittedAt: null,
    },
    business: null,
    approved: false,
  })
  assert.match(license.message, /찾지 못했어요/)
  assert.match(identity.message, /확인하지 못했어요/)
  assert.match(business.message, /잠시 안 돼요/)
})

const file = new File(['x'], 'id.pdf')
const base = {
  permitNumber: '',
  businessNumber: '',
  representativeName: '',
  openedAt: '',
  idDocument: file,
  breederAgreed: true,
}

test('가입 서류 단계: 번호 인증을 고르면 네 칸이 모두 있어야 넘어간다', () => {
  const empty = documentsSchema.safeParse({ ...base, verifyMethod: 'number' })
  assert.equal(empty.success, false)
  assert.deepEqual(empty.error.issues.map((issue) => issue.path[0]).sort(), [
    'businessNumber',
    'openedAt',
    'permitNumber',
    'representativeName',
  ])

  const filled = documentsSchema.safeParse({
    ...base,
    verifyMethod: 'number',
    permitNumber: '5700000-037-2021-0011',
    businessNumber: '123-45-67890',
    representativeName: '홍길동',
    openedAt: '2021-11-04',
  })
  assert.equal(filled.success, true)
})

test('가입 서류 단계: 서류 인증은 번호 칸이 비어도 되고 서류도 선택이다', () => {
  assert.equal(
    documentsSchema.safeParse({ ...base, verifyMethod: 'upload', idDocument: undefined }).success,
    true,
  )
})

test('번호 인증을 고르면 전에 골라 둔 서류 파일은 올리지 않는다', () => {
  assert.deepEqual(getSelectedBreederDocuments({ ...base, verifyMethod: 'number' }), [])
  assert.deepEqual(getSelectedBreederDocuments({ ...base, verifyMethod: 'upload' }), [
    { type: 'idCard', file },
  ])
})
