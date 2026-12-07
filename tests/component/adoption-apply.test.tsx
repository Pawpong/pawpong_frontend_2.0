import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { ApplyGate } from '@/app/(main)/(page)/adoption/[id]/apply/_ui/ApplyGate'
import { adopterQueries } from '@/entities/adopter'
import { adoptionQueries } from '@/entities/adoption'
import { applicationQueries } from '@/entities/application'
import { ApiError, apiClient } from '@/shared/api'
import type { AdopterProfileDto, AdoptionPetDetail } from '@/shared/types'

// 신청 주소로 바로 들어와도(뒤로 가기·공유 링크·열어 둔 채 분양이 끝남) 서버의 최신 응답으로 신청 가능 여부를
// 먼저 판단하고, 제출·임시저장은 한 번에 하나만 나간다 (#773)

const PET: AdoptionPetDetail = {
  petId: 'p1',
  breederId: 'b1',
  breederName: '행복브리더',
  name: '콩이',
  breed: '말티즈',
  petType: 'dog',
  gender: 'female',
  birthDate: '2026-09-01T00:00:00.000Z',
  price: 300000,
  status: 'available',
  primaryPhotoUrl: '',
  photoUrls: [],
  inquiryCount: 0,
  favoriteCount: 0,
  viewCount: 0,
  isFavorited: false,
  isPopular: false,
  createdAt: '2026-11-01T00:00:00.000Z',
  description: '',
  tags: [],
  vaccinationStatus: 'incomplete',
  vaccinationRecords: [],
  geneticTestStatus: 'incomplete',
  geneticTestRecords: [],
  parents: [],
  breeder: {
    breederId: 'b1',
    displayName: '행복브리더',
    profileImageUrl: '',
    locationText: '서울',
    bpm: 0,
  },
}

const PROFILE: AdopterProfileDto = {
  adopterId: 'a'.repeat(24),
  emailAddress: 'a@example.com',
  nickname: '입양자',
  accountStatus: 'active',
  authProvider: 'kakao',
  marketingAgreed: false,
  counselDefaultProfile: {},
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
}

let detail: AdoptionPetDetail | ApiError
let posts: string[] = []
let puts: string[] = []
/** 제출·임시저장 응답을 테스트가 원하는 때에 끝낸다 */
let settle: { submit?: () => void; draft?: () => void } = {}
/** 프로필 응답을 붙잡아 둔다 — 풀기 전까지 프로필 조회가 끝나지 않는다 */
let profileHold: Promise<void> | null = null
/** 브리더가 추가한 질문 */
let customQuestions: { id: string; type: string; label: string; required: boolean }[] = []
/** 서버의 임시저장본 응답 — 기본은 저장본 없음 */
let draftReply: () => Promise<unknown> = async () => null
/** 제출 요청 본문 */
let postBodies: unknown[] = []

const DRAFT_PLAN = '[저장본] 평일 저녁 산책'
const DRAFT_FAMILY = '[저장본] 부모님과 함께'
const DRAFT_ANSWER = '[저장본] 강아지를 10년 키웠어요'
const draftOf = (form: object) => ({ petId: 'p1', form, updatedAt: '2026-12-01T00:00:00.000Z' })
/** 저장본 응답을 붙잡아 두고, 돌려준 함수를 부르면 그때 도착한다 */
const holdDraft = (form: object) => {
  let release = () => {}
  const arrived = new Promise<void>((resolve) => {
    release = resolve
  })
  draftReply = async () => {
    await arrived
    return draftOf(form)
  }
  return () => release()
}

/** 이 계정으로 로그인한 쿠키 — 계정마다 토큰의 sub 가 다르다 */
const loginAs = (sub: string) => {
  const part = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '')
  const exp = Math.floor(Date.now() / 1000) + 3600
  const token = `${part({ alg: 'none' })}.${part({ sub, role: 'adopter', exp })}.x`
  document.cookie = `accessToken=${token}; path=/`
  document.cookie = 'userRole=adopter; path=/'
}

const ok = (data: unknown) => ({ data: { success: true, data } })
const later = (key: 'submit' | 'draft', data: unknown) =>
  new Promise((resolve) => {
    settle[key] = () => resolve(ok(data))
  })

beforeEach(() => {
  posts = []
  puts = []
  settle = {}
  profileHold = null
  customQuestions = []
  draftReply = async () => null
  postBodies = []
  loginAs('a'.repeat(24))
  vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
    if (url.endsWith('/adopter/profile')) {
      await profileHold
      return ok(PROFILE)
    }
    if (url.endsWith('/adoption/p1')) {
      if (detail instanceof ApiError) throw detail
      return ok(detail)
    }
    if (url.includes('/application-form'))
      return ok({ customQuestions, totalQuestions: customQuestions.length })
    if (url.includes('/application-drafts/p1')) return ok(await draftReply())
    return ok(null)
  })
  vi.spyOn(apiClient, 'post').mockImplementation(async (url, body) => {
    posts.push(url)
    postBodies.push(body)
    return later('submit', { applicationId: 'a1', message: '' })
  })
  vi.spyOn(apiClient, 'put').mockImplementation(async (url) => {
    puts.push(url)
    return later('draft', {})
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  onlineManager.setOnline(true)
  document.cookie = 'userRole=; path=/; max-age=0'
  document.cookie = 'accessToken=; path=/; max-age=0'
})

const renderGate = (client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) =>
  render(
    <QueryClientProvider client={client}>
      <ApplyGate petId="p1" />
    </QueryClientProvider>,
  )

/** 요청은 다음 틱에 나간다 — 정해진 수가 될 때까지 기다린 뒤, 더 나가지 않는지 잠시 더 본다 */
const settled = async (list: string[], count: number) => {
  await vi.waitFor(() => expect(list).toHaveLength(count))
  await new Promise((resolve) => setTimeout(resolve, 150))
  expect(list).toHaveLength(count)
}

const fillForm = async () => {
  await page
    .getByPlaceholder('생활패턴, 주거환경, 입양 시기 등을 입력해주세요')
    .fill('주말마다 산책')
  await page.getByPlaceholder('예) 배우자 1명, 자녀 1명, 부모님 1명').fill('배우자 1명')
  for (const label of [
    '개인정보 수집 및 이용에 동의합니다.',
    '정기 예방 접종/ 건강검진/ 훈련 등 기본 케어가 가능합니다.',
    '예상치 못한 질병/ 사고 치료비를 감당할 수 있습니다.',
    '모든 가족 구성원이 입양에 동의했습니다.',
  ])
    await page.getByText(label).click()
}

test('남아 있던 상세는 신청 가능이어도 서버의 최신 응답이 분양 완료면 신청서 대신 안내', async () => {
  detail = { ...PET, status: 'adopted' }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(adoptionQueries.detail('p1').queryKey, PET)
  await renderGate(client)

  await expect.element(page.getByText('분양이 완료된 개체예요.')).toBeVisible()
  await expect
    .element(page.getByRole('link', { name: /분양글로 돌아가기/ }))
    .toHaveAttribute('href', '/adoption/p1')
  await expect.element(page.getByText('입양 계획을 간단히 작성해 주세요')).not.toBeInTheDocument()
})

test('같은 개체에 이미 신청했으면 예약 중이어도 내 신청서로 안내', async () => {
  detail = { ...PET, status: 'reserved', myApplicationId: 'a9' }
  await renderGate()

  await expect.element(page.getByText('이미 신청한 개체예요.')).toBeVisible()
  await expect
    .element(page.getByRole('link', { name: /내 신청서 보기/ }))
    .toHaveAttribute('href', '/activity/applications/a9')
})

test('지워진 분양글이면 다시 시도 대신 찾을 수 없다는 안내', async () => {
  detail = new ApiError('해당 동물을 찾을 수 없습니다.', 400)
  await renderGate()

  await expect.element(page.getByText('삭제되었거나 찾을 수 없는 분양글이에요.')).toBeVisible()
  await expect.element(page.getByRole('button', { name: '다시 시도' })).not.toBeInTheDocument()
})

test('브리더 계정이면 신청서 대신 이유와 분양글로 돌아갈 링크', async () => {
  document.cookie = 'userRole=breeder; path=/'
  detail = PET
  await renderGate()

  await expect.element(page.getByText('입양 신청은 입양자만 할 수 있어요.')).toBeVisible()
})

test('상담하기를 연달아 눌러도 신청은 한 번만 나가고, 성공한 뒤에는 임시저장도 나가지 않는다', async () => {
  detail = PET
  await renderGate()
  await fillForm()
  await page.getByRole('button', { name: /상담 신청하기/ }).click()

  // 화면이 다시 그려지기 전의 연타 — 버튼이 꺼지기 전에 두 번 눌린다
  const confirm = page.getByRole('button', { name: '상담하기' }).element()
  ;(confirm as HTMLButtonElement).click()
  ;(confirm as HTMLButtonElement).click()
  await settled(posts, 1)

  settle.submit?.()
  // 성공 뒤 화면 이동 전(테스트에서는 이동하지 않는다)에 임시저장을 눌러도 나가지 않는다
  const draft = page.getByRole('button', { name: /임시저장/ })
  await expect.element(draft).toBeDisabled()
  ;(draft.element() as HTMLButtonElement).click()
  await settled(puts, 0)
})

test('임시저장 중에는 제출이, 제출 중에는 임시저장이 나가지 않는다', async () => {
  detail = PET
  await renderGate()
  await fillForm()

  const draft = page.getByRole('button', { name: /임시저장/ }).element() as HTMLButtonElement
  draft.click()
  draft.click()
  await settled(puts, 1)
  await expect.element(page.getByRole('button', { name: /상담 신청하기|제출 중/ })).toBeDisabled()

  settle.draft?.()
  await expect.element(page.getByRole('button', { name: /상담 신청하기/ })).toBeEnabled()
  await page.getByRole('button', { name: /상담 신청하기/ }).click()
  ;(page.getByRole('button', { name: '상담하기' }).element() as HTMLButtonElement).click()
  await settled(posts, 1)
  // 제출 중에는 확인 모달이 떠 있어 바깥 버튼이 가려진다 — 가려진 버튼을 직접 눌러도 나가지 않는다
  const hiddenDraft = page.getByRole('button', { name: /임시저장/, includeHidden: true })
  ;(hiddenDraft.element() as HTMLButtonElement).click()
  await settled(puts, 1)
})

test('다른 탭에서 계정이 바뀌면 앞 계정의 신청서를 새 계정으로 저장하지 않고 처음부터 다시 연다', async () => {
  detail = PET
  await renderGate()
  const plan = page.getByPlaceholder('생활패턴, 주거환경, 입양 시기 등을 입력해주세요')
  await plan.fill('앞 계정이 쓴 입양 계획')
  const historyLength = window.history.length

  // 다른 탭에서 계정을 바꿨고 이 탭은 아직 모른다 — 누르는 순간 확인해 보내지 않는다
  loginAs('b'.repeat(24))
  ;(page.getByRole('button', { name: /임시저장/ }).element() as HTMLButtonElement).click()
  await settled(puts, 0)
  await expect.element(page.getByText('로그인 정보가 바뀌었어요.', { exact: false })).toBeVisible()

  // 바뀐 걸 알아채면 새 계정으로 처음부터 판단하고, 앞 계정이 쓴 글은 남기지 않는다
  window.dispatchEvent(new Event('pawpong:auth-state-changed'))
  await expect.element(plan).toHaveValue('')
  // 신청서를 다시 띄워도 나가기 확인용 기록을 또 쌓지 않는다 — 뒤로가기 한 번에 나간다 (#778)
  expect(window.history.length).toBe(historyLength)
})

test('끊긴 채 들어왔다 다시 연결되면 프로필 확인이 끝난 뒤에야 신청서를 연다', async () => {
  detail = PET
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  // 예전에 받아 둔 프로필이 남아 있다 — 끊긴 동안 조회가 멈춰도 성공처럼 보인다
  client.setQueryData(adopterQueries.profile().queryKey, PROFILE)
  let releaseProfile = () => {}
  profileHold = new Promise((resolve) => {
    releaseProfile = resolve
  })
  onlineManager.setOnline(false)
  await renderGate(client)

  // 다시 연결 — 분양글은 바로 오지만 프로필 응답은 아직이다
  onlineManager.setOnline(true)
  const plan = page.getByPlaceholder('생활패턴, 주거환경, 입양 시기 등을 입력해주세요')
  await expect.element(page.getByText('분양글을 확인하는 중이에요.')).toBeVisible()
  await new Promise((resolve) => setTimeout(resolve, 200))
  await expect.element(plan).not.toBeInTheDocument()

  releaseProfile()
  await expect.element(plan).toBeVisible()
})

// 임시저장본 복원 (#775) — 신청서를 연 뒤 서버에서 받은 저장본으로 한 번, 사용자가 쓴 칸은 지킨다

const PLAN_INPUT = '생활패턴, 주거환경, 입양 시기 등을 입력해주세요'
const FAMILY_INPUT = '예) 배우자 1명, 자녀 1명, 부모님 1명'
const ANSWER_INPUT = '답변을 입력해주세요'
const QUESTION = { id: 'q1', type: 'textarea', label: '반려동물을 키워 본 경험', required: false }

test('저장본이 늦게 와도 먼저 쓴 칸·브리더 답은 그대로 두고 비어 있던 칸만 채운다', async () => {
  detail = PET
  customQuestions = [QUESTION]
  const arrive = holdDraft({
    adoptionPlan: DRAFT_PLAN,
    familyMembers: DRAFT_FAMILY,
    customResponses: [{ questionId: 'q1', answer: DRAFT_ANSWER }],
  })
  await renderGate()
  await page.getByPlaceholder(PLAN_INPUT).fill('내가 방금 쓴 입양 계획')
  await page.getByPlaceholder(ANSWER_INPUT).fill('내가 방금 쓴 답')

  arrive()
  await expect
    .element(page.getByText('임시저장한 신청서를 불러왔어요', { exact: false }))
    .toBeVisible()
  await expect.element(page.getByPlaceholder(PLAN_INPUT)).toHaveValue('내가 방금 쓴 입양 계획')
  await expect.element(page.getByPlaceholder(ANSWER_INPUT)).toHaveValue('내가 방금 쓴 답')
  await expect.element(page.getByPlaceholder(FAMILY_INPUT)).toHaveValue(DRAFT_FAMILY)
})

test('캐시에 예전 저장본이 남아 있어도 서버가 보낸 지금 저장본으로 채운다', async () => {
  detail = PET
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(
    applicationQueries.draft('p1').queryKey,
    draftOf({ adoptionPlan: '예전 저장본' }),
  )
  draftReply = async () => draftOf({ adoptionPlan: DRAFT_PLAN })
  await renderGate(client)

  await expect.element(page.getByPlaceholder(PLAN_INPUT)).toHaveValue(DRAFT_PLAN)
})

test('서버 조회가 실패하면 캐시에 저장본이 있어도 채우지 않는다', async () => {
  detail = PET
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(
    applicationQueries.draft('p1').queryKey,
    draftOf({ adoptionPlan: '예전 저장본' }),
  )
  draftReply = async () => {
    throw new ApiError('잠시 후 다시 시도해 주세요.', 503)
  }
  await renderGate(client)
  await expect.element(page.getByPlaceholder(PLAN_INPUT)).toBeVisible()
  await new Promise((resolve) => setTimeout(resolve, 300))

  await expect.element(page.getByPlaceholder(PLAN_INPUT)).toHaveValue('')
  await expect
    .element(page.getByText('임시저장한 신청서를 불러왔어요', { exact: false }))
    .not.toBeInTheDocument()
})

test('상담 확인 창을 연 뒤 도착한 저장본은 제출 내용에 섞이지 않는다', async () => {
  detail = PET
  customQuestions = [QUESTION]
  const arrive = holdDraft({
    adoptionPlan: DRAFT_PLAN,
    customResponses: [{ questionId: 'q1', answer: DRAFT_ANSWER }],
  })
  await renderGate()
  await fillForm()
  await page.getByRole('button', { name: /상담 신청하기/ }).click()
  await expect.element(page.getByRole('button', { name: '상담하기' })).toBeVisible()

  arrive()
  await new Promise((resolve) => setTimeout(resolve, 300))
  await page.getByRole('button', { name: '상담하기' }).click()
  await settled(posts, 1)
  expect(JSON.stringify(postBodies[0])).not.toContain('[저장본]')
})

test('상담 확인 창을 닫고 편집으로 돌아오면 그때 늦게 온 저장본을 채운다', async () => {
  detail = PET
  customQuestions = [QUESTION]
  const arrive = holdDraft({
    adoptionPlan: DRAFT_PLAN,
    customResponses: [{ questionId: 'q1', answer: DRAFT_ANSWER }],
  })
  await renderGate()
  await fillForm()
  await page.getByRole('button', { name: /상담 신청하기/ }).click()
  await expect.element(page.getByRole('button', { name: '상담하기' })).toBeVisible()

  arrive()
  await new Promise((resolve) => setTimeout(resolve, 300))
  // 창이 열린 동안은 보류 — 창을 닫으면 비워 둔 브리더 답만 채우고 쓴 입양 계획은 그대로
  await page.getByRole('dialog').getByRole('button', { name: '닫기' }).click()
  await expect.element(page.getByPlaceholder(ANSWER_INPUT)).toHaveValue(DRAFT_ANSWER)
  await expect.element(page.getByPlaceholder(PLAN_INPUT)).toHaveValue('주말마다 산책')
})

test('저장본만 불러온 상태에서도 브라우저 뒤로가기는 나가기 확인을 띄운다', async () => {
  detail = PET
  draftReply = async () => draftOf({ adoptionPlan: DRAFT_PLAN })
  await renderGate()
  await expect.element(page.getByPlaceholder(PLAN_INPUT)).toHaveValue(DRAFT_PLAN)

  window.history.back()
  await expect.element(page.getByText('입양 신청을 그만두시나요?')).toBeVisible()
})
