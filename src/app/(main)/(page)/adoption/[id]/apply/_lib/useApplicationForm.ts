'use client'

import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { useCreateApplication, useSaveApplicationDraft } from '@/features/application'
import { adopterQueries } from '@/entities/adopter'
import { applicationQueries } from '@/entities/application'
import { breederQueries } from '@/entities/breeder'
import { useExitGuard } from '@/shared/lib/useExitGuard'
import { useToast } from '@/shared/lib/useToast'
import { isAuthReadSessionCurrent } from '@/shared/lib/authReadSession'
import { normalizeApiError, type AuthReadSession } from '@/shared/api'
import { GENDER_LABEL } from '@/shared/types'
import type { AdoptionDetailDto } from '@/shared/types'
import { applicationSchema, type ApplicationFormValues } from './schema'
import { toCreateApplicationRequest } from './applicationRequest'
import {
  DRAFT_SAVED_MESSAGE,
  DRAFT_SAVE_ERROR_FALLBACK,
  SESSION_CHANGED_MESSAGE,
  SUBMIT_ERROR_FALLBACK,
} from './constants'

const useApplicationForm = (detail: AdoptionDetailDto, session: AuthReadSession | null) => {
  const router = useRouter()
  const { mutate: createApplication, isPending, isSuccess: isSubmitted } = useCreateApplication()
  // 제출·임시저장은 한 번에 하나 — 화면 갱신을 기다리지 않는 값이라 연타·번갈아 누르기도 막는다.
  // 제출이 성공하면 화면을 떠날 때까지 풀지 않는다(이동 전에 임시저장이 서버가 지운 저장본을 되살리지 않게)
  const busy = useRef<'submit' | 'draft' | 'submitted' | null>(null)

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    getValues,
    formState: { isValid, isDirty },
  } = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    mode: 'onChange',
    defaultValues: {
      adoptionPlan: '',
      privacyConsent: false,
      canProvideBasicCare: false,
      canAffordMedicalExpenses: false,
      familyMembers: '',
      allFamilyConsent: false,
      selfIntroduction: '',
      timeAwayFromHome: '',
      livingSpaceDescription: '',
    },
  })

  const {
    showGuard,
    requestExit,
    confirmExit: rawConfirmExit,
    cancelExit,
  } = useExitGuard({
    hasChanges: isDirty,
    // 입양 신청은 취소/X 시 입력 여부와 무관하게 항상 "그만두시나요?" 확인
    confirmAlways: true,
  })

  const handleCloseClick = () => {
    if (requestExit()) {
      router.back()
    }
  }

  // X/취소(programmatic)로 띄운 가드에서 "그만두기" 시 실제로 이탈.
  // useExitGuard가 심은 히스토리 1칸 + 폼 1칸을 되돌려야 진입 이전 페이지로 나가진다(브라우저 가드 경로와 동일 go(-2)).
  const confirmExit = () => rawConfirmExit(() => window.history.go(-2))

  // 제출 전 "입양 상담" 확인 모달 — 유효성 통과 시 바로 제출하지 않고 모달을 띄운다
  const [showConsultConfirm, setShowConsultConfirm] = useState(false)
  const pendingData = useRef<ApplicationFormValues | null>(null)

  const onSubmit = (data: ApplicationFormValues) => {
    pendingData.current = data
    setShowConsultConfirm(true)
  }

  // X/오버레이로 닫기 → consult 모달만 닫고 폼으로 복귀
  const cancelConsult = () => setShowConsultConfirm(false)

  // consult 모달의 "그만두기" → consult 닫고 기존 나가기 가드 모달 표시
  const giveUpFromConsult = () => {
    setShowConsultConfirm(false)
    handleCloseClick()
  }

  // 신청 실패(중복 신청 409 / 분양 불가 400 / 브리더·펫 없음 404)를 알리는 토스트.
  // 전역 MutationCache 는 5xx 를 Sentry 로 보낼 뿐이라 4xx 는 화면에서 직접 처리해야 한다.
  const toast = useToast()

  // 다른 탭에서 계정이 바뀌었으면 보내지 않는다 — 신청서를 연 계정의 글을 새 계정으로 남기지 않는다.
  // 바뀐 걸 알아채면 신청 화면(ApplyGate)이 처음부터 다시 판단하고, 여기는 그 사이를 막는다
  const sessionChanged = () => {
    if (session && isAuthReadSessionCurrent(session)) return false
    toast.error(SESSION_CHANGED_MESSAGE)
    return true
  }

  const confirmConsult = () => {
    const data = pendingData.current
    if (!data || busy.current) return
    if (sessionChanged()) {
      setShowConsultConfirm(false)
      return
    }
    busy.current = 'submit'
    const customResponses = customQuestions
      .filter((q) => customAnswers[q.id]?.trim())
      .map((q) => ({ questionId: q.id, answer: customAnswers[q.id].trim() }))
    createApplication(toCreateApplicationRequest(detail, data, customResponses), {
      onSuccess: () => {
        busy.current = 'submitted'
        setShowConsultConfirm(false)
        router.push(`/adoption/${detail.listingId}`)
      },
      onError: (error) => {
        busy.current = null
        // 모달을 닫아 폼으로 돌려보낸다 (입력값은 유지) — 서버 문구를 그대로 노출
        setShowConsultConfirm(false)
        toast.error(normalizeApiError(error, SUBMIT_ERROR_FALLBACK).message)
      },
    })
  }

  // 온보딩에서 '다음에 작성하기'로 조사 양식을 건너뛴 입양자에게만 조사 항목을 노출.
  // 서버가 답변이 하나도 없으면 counselDefaultProfile 을 null 로 내려준다 (건너뜀 판별의 유일한 근거).
  // 신청 화면(ApplyGate)이 들어올 때 새로 받은 프로필을 그대로 쓴다 — 여기서 다시 받으면 작성 중 실패로 폼이 내려갈 수 있다
  const adopterProfileQuery = useQuery({
    ...adopterQueries.profile(),
    throwOnError: false,
  })
  const adopterProfile = adopterProfileQuery.data
  const needsSurvey = adopterProfile?.counselDefaultProfile === null

  const petSummary = `${detail.name} . ${GENDER_LABEL[detail.gender]} . ${detail.birthDate}`

  // 브리더가 신청서 질문 관리에서 추가한 커스텀 질문 — react-hook-form 스키마는 정적이라
  // 브리더마다 다른 질문 목록을 태울 수 없어 별도 상태로 관리하고 제출 시 합친다.
  const customFormQuery = useQuery(breederQueries.applicationForm(detail.breeder.id))
  const customQuestions = customFormQuery.data?.customQuestions ?? []
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({})
  const setCustomAnswer = (questionId: string, value: string) =>
    setCustomAnswers((prev) => ({ ...prev, [questionId]: value }))

  // 임시저장 — 저장 버튼을 누를 때만 서버에 남긴다 (제출하면 서버가 지운다).
  // 신청서를 연 뒤 서버에서 받은 첫 응답으로 한 번만 채운다. 그 뒤 저장으로 다시 받아 온 값은 이미 화면에 있는 값이라 건너뛴다.
  const draftQuery = useQuery(applicationQueries.draft(detail.listingId))
  const { mutate: saveDraftMutate, isPending: isSavingDraft } = useSaveApplicationDraft()
  const [draftRestored, setDraftRestored] = useState(false)
  const draftChecked = useRef(false)
  const draftArrived = draftQuery.isFetchedAfterMount && !draftQuery.isFetching
  useEffect(() => {
    // 캐시에 남은 예전 저장본으로 먼저 채우면 서버의 새 저장본을 "이미 채움"으로 놓친다 — 연 뒤 받은 응답만 본다
    if (draftChecked.current || !draftArrived) return
    // 상담 확인 창이 열려 있으면 보류한다 — 지금 채우면 이미 담아 둔 답과 섞여 제출된다.
    // 창을 닫고 편집으로 돌아오면(showConsultConfirm 이 바뀌어) 다시 들어와 그때 한 번 채운다
    if (showConsultConfirm) return
    draftChecked.current = true
    // 서버 조회가 실패하면 캐시가 있어도 채우지 않는다. 제출에 성공해 떠나는 중이면 채우지 않는다
    if (!draftQuery.isSuccess || !draftQuery.data || busy.current === 'submitted') return
    const { customResponses = [], ...values } = draftQuery.data.form
    // keepDirtyValues — 저장본이 오기 전에 사용자가 고친 칸은 그대로 둔다(썼다 지워 빈칸이 된 칸은 안 고친 칸으로 보고 채운다).
    // keepDefaultValues — 불러온 값도 '수정됨'으로 쳐서 나가기 확인이 그대로 동작한다
    reset({ ...getValues(), ...values }, { keepDefaultValues: true, keepDirtyValues: true })
    // 폼 바깥 상태(브리더 질문 답)도 같다 — 이미 쓴 답이 저장본을 이긴다
    const restored = Object.fromEntries(customResponses.map((r) => [r.questionId, r.answer]))
    setCustomAnswers((typed) => ({
      ...restored,
      ...Object.fromEntries(Object.entries(typed).filter(([, answer]) => answer.trim())),
    }))
    setDraftRestored(true)
  }, [draftArrived, draftQuery.isSuccess, draftQuery.data, showConsultConfirm, reset, getValues])

  const saveDraft = () => {
    if (busy.current || sessionChanged()) return
    busy.current = 'draft'
    // 동의 체크는 남기지 않는다 — 제출 때마다 다시 확인받는다
    const {
      adoptionPlan,
      familyMembers,
      selfIntroduction,
      timeAwayFromHome,
      livingSpaceDescription,
    } = getValues()
    const customResponses = Object.entries(customAnswers).map(([questionId, answer]) => ({
      questionId,
      answer,
    }))
    saveDraftMutate(
      {
        petId: detail.listingId,
        form: {
          adoptionPlan,
          familyMembers,
          selfIntroduction,
          timeAwayFromHome,
          livingSpaceDescription,
          customResponses,
        },
      },
      {
        onSuccess: () => toast.success(DRAFT_SAVED_MESSAGE),
        onError: (error) =>
          toast.error(normalizeApiError(error, DRAFT_SAVE_ERROR_FALLBACK).message),
        onSettled: () => {
          busy.current = null
        },
      },
    )
  }

  const customQuestionsValid = customQuestions.every(
    (q) => !q.required || (customAnswers[q.id]?.trim().length ?? 0) > 0,
  )

  return {
    register,
    control,
    handleSubmit,
    watch,
    isValid: isValid && customQuestionsValid,
    isPending,
    /** 제출 중·제출 완료·임시저장 중 — 이때는 제출·임시저장 버튼을 모두 끈다 */
    isBusy: isPending || isSubmitted || isSavingDraft,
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
    dismissDraftRestored: () => setDraftRestored(false),
    isProfilePending: adopterProfileQuery.isPending,
    isProfileError: adopterProfileQuery.isError,
    retryProfile: adopterProfileQuery.refetch,
    isFetching: adopterProfileQuery.isFetching,
    toast,
  }
}

export { useApplicationForm }
