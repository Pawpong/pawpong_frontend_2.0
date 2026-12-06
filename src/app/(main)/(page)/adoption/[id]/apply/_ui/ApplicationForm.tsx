'use client'

import { useRouter } from 'next/navigation'
import { AlertCircleIcon, CheckIcon, InfoIcon, PawPrintIcon } from '@/shared/assets'
import {
  AlertMessage,
  AsyncState,
  CtaModal,
  ExitConfirmModal,
  FooterCtaBar,
  NavigationBar,
} from '@/shared/ui'
import type { AdoptionDetailDto } from '@/shared/types'
import type { AuthReadSession } from '@/shared/api'
import { useApplicationForm } from '../_lib/useApplicationForm'
import {
  ADOPTION_PLAN_FIELD,
  APPLY_TITLE,
  ALL_FAMILY_CONSENT_LABEL,
  CONSENT_CHECKS,
  CONSENT_CHECKS_TITLE,
  CONSULT_CONFIRM_TITLE,
  EXIT_CONFIRM_TITLE,
  EXIT_DRAFT_NOTICE,
  DRAFT_RESTORED_MESSAGE,
  DRAFT_SAVE_LABEL,
  DRAFT_SAVING_LABEL,
  FAMILY_MEMBERS_FIELD,
  PET_FIELD_TITLE,
  SURVEY_FIELDS,
} from '../_lib/constants'
import { PetInfoCard } from './PetInfoCard'
import {
  LabeledField,
  CountedTextareaField,
  ReadonlyInput,
  CheckboxField,
  CustomQuestionField,
} from './FormFields'

interface ApplicationFormProps {
  detail: AdoptionDetailDto
  /** 신청서를 연 계정 — 저장·제출 직전에 아직 같은 계정인지 확인한다 */
  session: AuthReadSession | null
}

const ApplicationForm = ({ detail, session }: ApplicationFormProps) => {
  const router = useRouter()
  const {
    register,
    control,
    handleSubmit,
    watch,
    isValid,
    isPending,
    isBusy,
    showGuard,
    confirmExit,
    cancelExit,
    handleCloseClick,
    onSubmit,
    showConsultConfirm,
    confirmConsult,
    cancelConsult,
    giveUpFromConsult,
    petSummary,
    needsSurvey,
    customQuestions,
    customAnswers,
    setCustomAnswer,
    saveDraft,
    isSavingDraft,
    draftRestored,
    dismissDraftRestored,
    isProfilePending,
    isProfileError,
    retryProfile,
    toast,
    isFetching: isRetrying,
  } = useApplicationForm(detail, session)

  const stickyHeader = (
    <div data-page-top className="sticky top-(--header-h) z-sticky frame-bleed bg-white tab:top-14">
      <NavigationBar title={APPLY_TITLE} icon="close" onBack={handleCloseClick} />
      <PetInfoCard detail={detail} />
    </div>
  )

  // 조사 건너뜀 여부를 확인하지 못한 상태에서 폼을 열면 서버 필수 흐름을 누락할 수 있으므로
  // 프로필 조회가 복구될 때까지 같은 화면 안에서 재시도한다.
  if (isProfilePending || isProfileError) {
    // 폼을 아직 열지도 못한 상태라 지킬 입력값이 없다 — 나가기 확인 모달 없이 바로 되돌아간다.
    // (이 분기는 아래 ExitConfirmModal 앞에서 return 하므로, 여기서 handleCloseClick 을 쓰면
    //  모달 플래그만 켜지고 그릴 모달이 없어 X 버튼이 먹통이 된다)
    return (
      <div>
        <div
          data-page-top
          className="sticky top-(--header-h) z-sticky frame-bleed bg-white tab:top-14"
        >
          <NavigationBar title={APPLY_TITLE} icon="close" onBack={() => router.back()} />
          <PetInfoCard detail={detail} />
        </div>
        <AsyncState
          status={isProfileError ? 'error' : 'loading'}
          message={
            isProfileError ? '신청자 정보를 불러오지 못했어요.' : '신청자 정보를 불러오는 중이에요.'
          }
          onRetry={isProfileError ? () => void retryProfile() : undefined}
          isRetrying={isRetrying}
          className="min-h-[24rem]"
        />
      </div>
    )
  }

  return (
    <div>
      {/* ═══ 상단 고정 영역 — GNB(sticky top-0) 아래에 서브헤더 + 동물 정보 카드를 함께 sticky ═══ */}
      {/* top 값 = GNB 높이(모바일 48px / 탭+ ≈56px) 기준 오프셋 */}
      {stickyHeader}

      {/* ═══ 안내 배너 (정보 카드 하단) — 좌우는 페이지 틀, 아래 32 / 정보 카드와 동일하게 max-w-[57.5rem] 중앙 컬럼, 텍스트 좌측 정렬 ═══ */}
      <div className="flex flex-col items-center gap-4 pb-8">
        <p className="w-full max-w-[55rem] font-cafe24 text-sm leading-[1.5] text-neutral-850">
          입양 신청서 작성 이후,
          <br />
          담당 브리더와 채팅을 통해 더 자세한 입양 계획을 세워보세요
        </p>
        {draftRestored && (
          <div className="w-full max-w-[55rem]">
            <AlertMessage
              status="info"
              size="responsive"
              icon={InfoIcon}
              message={DRAFT_RESTORED_MESSAGE}
              onClose={dismissDraftRestored}
            />
          </div>
        )}
      </div>

      {/* ═══ 폼 영역 (Figma 1237-41470) — 모바일: 박스 없음 / 탭+: point-50 카드(#fffff1 p40 rounded12 max-w880) ═══ */}
      <form onSubmit={handleSubmit(onSubmit)}>
        {/* 페이지 틀 아래 여백에 더해 fixed CTA 바 높이(mo 80 / tab+ 64)만큼 비켜 둔다 */}
        {/* 아래 여백 = 고정 바 높이 (mo 80 / tab+ 94) */}
        <div className="pb-20 tab:pb-[5.875rem]">
          <div className="mx-auto max-w-[55rem]">
            {/* 폼 박스 — 섹션 간 gap 40 */}
            <div className="flex flex-col gap-10 tab:rounded-xl tab:bg-point-50 tab:p-10">
              {/* 입양하는 동물 (읽기 전용) */}
              <LabeledField title={PET_FIELD_TITLE}>
                <ReadonlyInput value={petSummary} />
              </LabeledField>

              {/* 조사 건너뛴 입양자용 조사 항목 (선택) — 시안상 '입양 계획' 바로 위에 온다 */}
              {needsSurvey &&
                SURVEY_FIELDS.map((field) => (
                  <CountedTextareaField
                    key={field.name}
                    {...field}
                    requirement="선택"
                    register={register}
                    watch={watch}
                  />
                ))}

              {/* 인라인이던 문구를 상수로 — 조사 항목과 같은 형태로 통일 */}
              <CountedTextareaField {...ADOPTION_PLAN_FIELD} register={register} watch={watch} />

              {/* 입양준비 확인 체크 */}
              <LabeledField title={CONSENT_CHECKS_TITLE} size="lg" gap="gap-5">
                <div className="flex flex-col gap-3">
                  {CONSENT_CHECKS.map(({ name, label }) => (
                    <CheckboxField key={name} control={control} name={name} label={label} />
                  ))}
                </div>
              </LabeledField>

              <CountedTextareaField {...FAMILY_MEMBERS_FIELD} register={register} watch={watch} />

              {/* 모든 가족 동의 */}
              <CheckboxField
                control={control}
                name="allFamilyConsent"
                label={ALL_FAMILY_CONSENT_LABEL}
              />

              {/* 브리더가 신청서 질문 관리에서 추가한 질문 — 없으면 렌더링하지 않는다 */}
              {customQuestions.map((question) => (
                <CustomQuestionField
                  key={question.id}
                  question={question}
                  value={customAnswers[question.id] ?? ''}
                  onChange={(value) => setCustomAnswer(question.id, value)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* ═══ 하단 CTA 바 (Figma 1654-161691/97/03) ═══ */}
        {/* 나가기는 상단 X 가 맡고, 하단 보조 버튼은 분양글 작성처럼 임시저장으로 쓴다 */}
        {/* 공통 하단 바 — 모바일은 두 버튼 반반 */}
        <FooterCtaBar
          secondary={{
            label: isSavingDraft ? DRAFT_SAVING_LABEL : DRAFT_SAVE_LABEL,
            onClick: saveDraft,
            disabled: isBusy,
          }}
          primary={{
            type: 'submit',
            disabled: !isValid || isBusy,
            label: isPending ? (
              '제출 중…'
            ) : (
              <>
                <span className="tab:hidden">상담 신청하기</span>
                <span className="hidden tab:inline pc:hidden">입양 상담</span>
                <span className="hidden pc:inline">입양 상담하기</span>
              </>
            ),
          }}
        >
          {/* 신청 실패·임시저장 결과 토스트 — 위치(바 높이 기준)는 FooterCtaBar가 잡는다 */}
          {toast.current && (
            <AlertMessage
              status={toast.current.status}
              size="responsive"
              icon={toast.current.status === 'error' ? AlertCircleIcon : CheckIcon}
              message={toast.current.message}
              onClose={toast.hide}
            />
          )}
        </FooterCtaBar>
      </form>

      {/* ═══ 나가기 확인 모달 (공통 ExitConfirmModal) ═══ */}
      <ExitConfirmModal
        open={showGuard}
        onClose={cancelExit}
        onConfirm={confirmExit}
        title={EXIT_CONFIRM_TITLE}
        description={EXIT_DRAFT_NOTICE}
      />

      {/* ═══ 입양 상담 확인 모달 (Figma 1955-262642) — 제출 버튼 → 이 모달 → "상담하기"로 실제 신청 ═══ */}
      <CtaModal
        open={showConsultConfirm}
        onOpenChange={(isOpen) => !isOpen && cancelConsult()}
        icon={<PawPrintIcon className="size-9 text-neutral-700" />}
        title={CONSULT_CONFIRM_TITLE}
        direction="row"
        actions={[
          { label: '그만두기', intent: 'secondary', onClick: giveUpFromConsult },
          { label: '상담하기', intent: 'primary', onClick: confirmConsult, disabled: isBusy },
        ]}
      />
    </div>
  )
}

export { ApplicationForm }
