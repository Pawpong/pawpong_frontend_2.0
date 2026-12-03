'use client'

import { AlertCircleIcon } from '@/shared/assets'
import { AlertMessage, ExitConfirmModal, FooterCtaBar, NavigationBar } from '@/shared/ui'
import type { ApplicationDetailDto } from '@/shared/types'
import {
  LabeledField,
  CountedTextareaField,
  CheckboxField,
} from '@/app/(main)/(page)/adoption/[id]/apply/_ui/FormFields'
import {
  ADOPTION_PLAN_FIELD,
  ALL_FAMILY_CONSENT_LABEL,
  CONSENT_CHECKS,
  CONSENT_CHECKS_TITLE,
  FAMILY_MEMBERS_FIELD,
} from '@/app/(main)/(page)/adoption/[id]/apply/_lib/constants'
import { useEditApplicationForm } from '../_lib/useEditApplicationForm'
import { PAGE_TITLE } from '@/shared/config'

interface EditApplicationFormFieldsProps {
  applicationId: string
  detail: ApplicationDetailDto
}

const EditApplicationFormFields = ({ applicationId, detail }: EditApplicationFormFieldsProps) => {
  const {
    register,
    control,
    handleSubmit,
    watch,
    isValid,
    isPending,
    showGuard,
    confirmExit,
    cancelExit,
    handleCloseClick,
    onSubmit,
    toast,
  } = useEditApplicationForm(applicationId, detail)

  return (
    <div>
      <div
        data-page-top
        className="sticky top-(--header-h) z-sticky frame-bleed border-b border-neutral-150 bg-white tab:top-14"
      >
        <NavigationBar title={PAGE_TITLE.applicationEdit} icon="close" onBack={handleCloseClick} />
        <div className="py-3">
          <p className="text-sm font-medium text-neutral-700">
            {detail.breederName} · {detail.petName || '입양 상담 신청'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        {/* 아래 여백 = 고정 바 높이 (mo 80 / tab+ 94) */}
        <div className="pb-20 tab:pb-[5.875rem]">
          <div className="mx-auto max-w-[55rem]">
            <div className="flex flex-col gap-10 tab:rounded-xl tab:bg-point-50 tab:p-10">
              <CountedTextareaField {...ADOPTION_PLAN_FIELD} register={register} watch={watch} />

              <LabeledField title={CONSENT_CHECKS_TITLE} size="lg" gap="gap-5">
                <div className="flex flex-col gap-3">
                  {CONSENT_CHECKS.map(({ name, label }) => (
                    <CheckboxField key={name} control={control} name={name} label={label} />
                  ))}
                </div>
              </LabeledField>

              <CountedTextareaField {...FAMILY_MEMBERS_FIELD} register={register} watch={watch} />

              <CheckboxField
                control={control}
                name="allFamilyConsent"
                label={ALL_FAMILY_CONSENT_LABEL}
              />
            </div>
          </div>
        </div>

        <FooterCtaBar
          secondary={{ label: '취소', onClick: handleCloseClick }}
          primary={{
            type: 'submit',
            disabled: !isValid || isPending,
            label: isPending ? '저장 중…' : '수정 완료',
          }}
        >
          {toast.current && (
            <AlertMessage
              status="error"
              size="responsive"
              icon={AlertCircleIcon}
              message={toast.current.message}
              onClose={toast.hide}
            />
          )}
        </FooterCtaBar>
      </form>

      <ExitConfirmModal
        open={showGuard}
        onClose={cancelExit}
        onConfirm={confirmExit}
        title="신청서 수정을 그만두시나요?"
      />
    </div>
  )
}

export { EditApplicationFormFields }
