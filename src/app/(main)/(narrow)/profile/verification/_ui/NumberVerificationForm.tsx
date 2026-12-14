'use client'

import { useState } from 'react'
import { PUBLIC_DATA_VERIFY_FIELDS, toPublicDataVerifySteps } from '@/entities/breeder'
import { useVerifyBreederByPublicData } from '@/features/breeder'
import { normalizeApiError } from '@/shared/api'
import { AlertCircleIcon, CheckIcon } from '@/shared/assets'
import { AlertMessage, Button, Input, InputField } from '@/shared/ui'
import type { VerifyBreederByPublicDataRequest } from '@/shared/types'

const EMPTY: VerifyBreederByPublicDataRequest = {
  permitNumber: '',
  businessNumber: '',
  representativeName: '',
  openedAt: '',
}

interface NumberVerificationFormProps {
  /** 번호로 안 될 때 서류 업로드로 넘어간다. 이미 서류를 낸 상태면 넘기지 않는다 */
  onUploadInstead?: () => void
}

/** 번호 인증 — 공공데이터와 모두 맞으면 서버가 바로 인증 완료로 바꾸고, 화면은 프로필 재조회로 바뀐다 */
const NumberVerificationForm = ({ onUploadInstead }: NumberVerificationFormProps) => {
  const verify = useVerifyBreederByPublicData()
  const [values, setValues] = useState(EMPTY)
  const isFilled = PUBLIC_DATA_VERIFY_FIELDS.every(({ name }) => values[name].trim())
  const result = verify.data && !verify.data.approved ? verify.data : null

  return (
    <section aria-label="번호로 인증하기" className="flex flex-col gap-5">
      {PUBLIC_DATA_VERIFY_FIELDS.map((field) => (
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
            {toPublicDataVerifySteps(result).map((step) => (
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
          {onUploadInstead && (
            <Button intent="secondary" size="md" width="full" onClick={onUploadInstead}>
              서류로 인증하기
            </Button>
          )}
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
