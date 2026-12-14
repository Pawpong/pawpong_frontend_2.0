'use client'

import { useState } from 'react'
import { useVerifyBreederByPublicData } from '@/features/breeder'
import { normalizeApiError } from '@/shared/api'
import { AlertCircleIcon, CheckIcon } from '@/shared/assets'
import { AlertMessage, Button, Input, InputField } from '@/shared/ui'
import type {
  VerifyBreederByPublicDataRequest,
  VerifyBreederByPublicDataResponse,
} from '@/shared/types'

const FIELDS: {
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

const EMPTY: VerifyBreederByPublicDataRequest = {
  permitNumber: '',
  businessNumber: '',
  representativeName: '',
  openedAt: '',
}

const UNAVAILABLE = '공공데이터 조회가 잠시 안 돼요. 잠시 후 다시 시도해 주세요.'

/** 서버 결과를 '허가 / 대표자 / 사업자 상태' 세 줄로 풀어 쓴다 */
const toVerifySteps = ({ animalProduction, business }: VerifyBreederByPublicDataResponse) => {
  const license = animalProduction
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

interface NumberVerificationFormProps {
  /** 번호로 안 될 때 서류 업로드로 넘어간다 */
  onUploadInstead: () => void
}

/** 번호 인증 — 공공데이터와 모두 맞으면 서버가 바로 인증 완료로 바꾸고, 화면은 프로필 재조회로 바뀐다 */
const NumberVerificationForm = ({ onUploadInstead }: NumberVerificationFormProps) => {
  const verify = useVerifyBreederByPublicData()
  const [values, setValues] = useState(EMPTY)
  const isFilled = FIELDS.every(({ name }) => values[name].trim())
  const result = verify.data && !verify.data.approved ? verify.data : null

  return (
    <section aria-label="번호로 인증하기" className="flex flex-col gap-5">
      {FIELDS.map((field) => (
        <InputField key={field.name} label={field.label} required>
          <Input
            className="mt-2"
            aria-label={field.label}
            value={values[field.name]}
            placeholder={field.placeholder}
            inputMode={field.inputMode}
            autoComplete="off"
            onChange={(event) =>
              setValues((prev) => ({ ...prev, [field.name]: event.target.value }))
            }
          />
          {field.hint && <p className="mt-1.5 text-xs text-neutral-700">{field.hint}</p>}
        </InputField>
      ))}

      {verify.isError && (
        <AlertMessage
          status="error"
          size="sm"
          icon={AlertCircleIcon}
          message={
            normalizeApiError(verify.error, '확인하지 못했어요. 잠시 후 다시 시도해 주세요.')
              .message
          }
        />
      )}

      {result && (
        <section
          aria-live="polite"
          className="flex flex-col gap-4 rounded-xl border border-error-200 bg-error-50 p-4"
        >
          <h2 className="text-base font-semibold text-neutral-850">번호로 인증하지 못했어요</h2>
          <ul className="flex flex-col gap-3">
            {toVerifySteps(result).map((step) => (
              <li key={step.key} className="flex items-start gap-2">
                {step.ok ? (
                  <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary-600" />
                ) : (
                  <AlertCircleIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-error-500" />
                )}
                <span className="text-sm leading-relaxed text-neutral-800">
                  <span className="font-semibold">{step.label}</span>
                  <span className="sr-only">{step.ok ? ' 통과' : ' 실패'}</span>
                  <br />
                  {step.message}
                </span>
              </li>
            ))}
          </ul>
          <Button intent="secondary" size="md" width="full" onClick={onUploadInstead}>
            서류로 인증하기
          </Button>
        </section>
      )}

      <Button
        size="lg"
        width="full"
        onClick={() => verify.mutate(values)}
        disabled={!isFilled || verify.isPending}
      >
        {verify.isPending ? '확인하는 중…' : '번호로 인증하기'}
      </Button>
    </section>
  )
}

export { NumberVerificationForm }
