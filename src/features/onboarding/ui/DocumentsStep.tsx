'use client'

import { useState } from 'react'
import { Controller } from 'react-hook-form'
import { useStepForm } from '../model/useStepForm'
import { useBreederSignup } from '../model/useBreederSignup'
import { documentsSchema } from '../model/schema'
import { PUBLIC_DATA_VERIFY_FIELDS } from '@/entities/breeder'
import { Input, InputField, PolicyModal } from '@/shared/ui'
import { RadioCardGroup } from '@/shared/ui/RadioCardGroup'
import { POLICIES } from '../model/policyContent'
import { cn } from '@/shared/lib/cn'
import { STEP_LAYOUT } from '../model/stepLayout'
import { StepContainer } from './StepContainer'
import { ExistingAccountLoginButton } from './ExistingAccountLoginButton'
import { DocumentUploadButton } from './DocumentUploadButton'
import { CheckboxField } from './CheckboxField'
import { FieldError } from './FieldError'
import { BREEDER_DOCUMENT_FIELDS } from '../model/breederDocuments'

const VERIFY_METHOD_OPTIONS = [
  {
    value: 'number',
    label: '번호로 인증하기',
    description: '허가번호와 사업자 정보가 공공데이터와 맞으면 가입하면서 바로 인증돼요.',
  },
  {
    value: 'upload',
    label: '서류로 인증하기',
    description: '허가증·신분증을 올리면 운영팀이 확인해요. 사업자등록이 없을 때 골라 주세요.',
  },
]

const DocumentsStep = () => {
  // 브리더 플로우의 마지막 데이터 단계 — 서류 업로드 + 가입 호출은 useBreederSignup 이 담당한다
  const { submit, isPending, error, existingProvider } = useBreederSignup()
  const [pledgeOpen, setPledgeOpen] = useState(false)

  const { control, register, formState, handleSubmit, watch, setValue, goBack } = useStepForm(
    'documents',
    documentsSchema,
    {
      verifyMethod: 'number',
      permitNumber: '',
      businessNumber: '',
      representativeName: '',
      openedAt: '',
      idDocument: undefined,
      registrationCert: undefined,
      breederAgreed: false,
    },
  )

  const verifyMethod = watch('verifyMethod')
  const idDocument = watch('idDocument')
  const registrationCert = watch('registrationCert')

  return (
    <StepContainer
      title="브리더 인증을 해주세요"
      subtitle="인증을 마쳐야 탐색에 노출되고 입양 신청을 받을 수 있어요."
      onNext={() => handleSubmit(submit)()}
      onBack={goBack}
      nextLabel={isPending ? '가입 중…' : '가입 완료하기'}
      nextDisabled={isPending}
      navError={error ?? undefined}
      navExtraButtons={
        existingProvider && <ExistingAccountLoginButton provider={existingProvider} />
      }
    >
      <Controller
        name="verifyMethod"
        control={control}
        render={({ field }) => (
          <div className="w-full">
            <RadioCardGroup
              name={field.name}
              label="인증 방법"
              required={false}
              value={field.value}
              options={VERIFY_METHOD_OPTIONS}
              onChange={(value) => field.onChange(value === 'upload' ? 'upload' : 'number')}
            />
          </div>
        )}
      />

      {verifyMethod === 'upload' && (
        <p className="w-full rounded-xl bg-secondary-50 p-4 text-body-md text-neutral-700">
          서류 첨부는 선택사항이에요. 가입 후에도 올릴 수 있어요.
          <br />
          JPG, PNG, WEBP 또는 PDF 파일을 등록해주세요.
        </p>
      )}
      {/* 서류 영역 — 행 간격 spacing/16 (Figma 3134-343522) */}
      <div className={cn('flex w-full flex-col', STEP_LAYOUT.fieldGap)}>
        {verifyMethod === 'number'
          ? PUBLIC_DATA_VERIFY_FIELDS.map((field) => (
              <InputField
                key={field.name}
                label={field.label}
                required
                error={formState.errors[field.name]?.message}
              >
                <Input
                  className="mt-2"
                  aria-label={field.label}
                  placeholder={field.placeholder}
                  inputMode={field.inputMode}
                  autoComplete="off"
                  {...register(field.name)}
                />
                {field.hint && <p className="mt-1.5 text-xs text-neutral-700">{field.hint}</p>}
              </InputField>
            ))
          : BREEDER_DOCUMENT_FIELDS.map(({ field, label }) => {
              const selectedFile = field === 'idDocument' ? idDocument : registrationCert
              return (
                <DocumentUploadButton
                  key={field}
                  label={`${label} (선택)`}
                  selectedFileName={selectedFile?.name}
                  onFileSelect={(file) => setValue(field, file)}
                />
              )
            })}

        <Controller
          name="breederAgreed"
          control={control}
          render={({ field, fieldState }) => (
            <div>
              <CheckboxField
                label="(필수) 브리더 입점 서약서"
                checked={field.value}
                onCheckedChange={field.onChange}
                hasDetailLink
                onDetailClick={() => setPledgeOpen(true)}
                className="mt-4"
              />
              <FieldError message={fieldState.error?.message} />
            </div>
          )}
        />
      </div>

      <PolicyModal
        open={pledgeOpen}
        onOpenChange={setPledgeOpen}
        title={POLICIES.breederPledge.title}
        content={POLICIES.breederPledge.content}
      />
    </StepContainer>
  )
}

export { DocumentsStep }
