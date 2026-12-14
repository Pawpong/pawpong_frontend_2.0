import type {
  BreederVerificationDto,
  BreederVerificationStatus,
  VerifyBreederByPublicDataRequest,
  VerifyBreederByPublicDataResponse,
} from '@/shared/types'

/** 번호 인증 입력 칸 — 인증 화면과 가입 서류 단계가 같은 칸을 쓴다 */
export const PUBLIC_DATA_VERIFY_FIELDS: {
  name: keyof VerifyBreederByPublicDataRequest
  label: string
  placeholder: string
  hint?: string
  inputMode: 'numeric' | 'text'
}[] = [
  {
    name: 'permitNumber',
    label: '동물생산업 허가번호',
    placeholder: '예) 5700000-037-2021-0011',
    hint: "허가증 맨 위 '허가번호 제 ○○○ 호'의 숫자예요.",
    inputMode: 'numeric',
  },
  {
    name: 'businessNumber',
    label: '사업자등록번호',
    placeholder: '예) 123-45-67890',
    hint: '사업자등록증의 10자리 번호예요.',
    inputMode: 'numeric',
  },
  {
    name: 'representativeName',
    label: '대표자 이름',
    placeholder: '사업자등록증에 적힌 이름',
    inputMode: 'text',
  },
  {
    name: 'openedAt',
    label: '개업일',
    placeholder: '예) 2021-11-04',
    hint: '사업자등록증의 개업연월일이에요.',
    inputMode: 'numeric',
  },
]

const UNAVAILABLE = '공공데이터 조회가 잠시 안 돼요. 잠시 후 다시 시도해 주세요.'

/** 서버 결과를 '허가 / 대표자 / 사업자 상태' 세 줄로 풀어 쓴다 */
export const toPublicDataVerifySteps = ({
  animalProduction: license,
  business,
}: VerifyBreederByPublicDataResponse) => {
  const licenseMessage =
    license.status === 'active'
      ? `${license.businessName ?? '업체'} · ${license.permittedAt ?? ''} 허가 · 영업 중`
      : license.status === 'not_found'
        ? '허가번호로 등록된 업체를 찾지 못했어요.'
        : license.status === 'unavailable'
          ? UNAVAILABLE
          : `${license.businessName ?? '업체'} · ${license.statusName ?? '영업 중이 아닌'} 상태예요.`

  const identityMessage =
    business?.identityMatched === true
      ? '사업자번호·대표자·개업일이 국세청 정보와 맞아요.'
      : business?.identityMatched === false
        ? '사업자번호·대표자·개업일이 국세청 정보와 맞지 않아요.'
        : '국세청 정보와 맞는지 확인하지 못했어요.'

  const businessMessage =
    business?.status === 'active'
      ? '계속사업자예요.'
      : business?.status === 'not_registered'
        ? '국세청에 등록되지 않은 사업자번호예요.'
        : business?.status === 'unavailable' || !business
          ? UNAVAILABLE
          : `${business.statusName ?? '영업 중이 아닌'} 상태예요.`

  return [
    {
      key: 'license',
      label: '동물생산업 허가',
      ok: license.status === 'active',
      message: licenseMessage,
    },
    {
      key: 'identity',
      label: '사업자 대표자 확인',
      ok: business?.identityMatched === true,
      message: identityMessage,
    },
    {
      key: 'business',
      label: '사업자 상태',
      ok: business?.status === 'active',
      message: businessMessage,
    },
  ]
}

/**
 * 화면에 보일 인증 상태.
 * 백엔드는 가입 직후 서류가 없어도 'pending' 으로 저장해 '제출 전' 을 보내지 않는다.
 * 서류 없는 pending 을 '심사 대기' 로 보이면 낼 방법이 없으니 '제출 전' 으로 바꿔 보인다.
 */
export const toDisplayVerificationStatus = (
  verification: Pick<BreederVerificationDto, 'status' | 'documents'>,
): BreederVerificationStatus =>
  verification.status === 'pending' && !verification.documents?.length
    ? 'not_submitted'
    : verification.status
