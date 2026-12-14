import type {
  ProfileFormData,
  InfoFormData,
  SurveyFormData,
  AnimalSelectFormData,
  KennelInfoFormData,
  DocumentsFormData,
} from './schema'

export type UserType = 'general' | 'breeder'

/** 스텝 id → 그 스텝이 채우는 폼 데이터. 컨텍스트의 formData 타입 소스 */
export interface OnboardingFormData {
  profile: ProfileFormData
  info: InfoFormData
  survey: SurveyFormData
  'animal-select': AnimalSelectFormData
  'kennel-info': KennelInfoFormData
  documents: DocumentsFormData
}

export type FormStepId = keyof OnboardingFormData
export type StepId = FormStepId | 'complete'

export const USER_TYPE_OPTIONS = [
  { value: 'breeder', label: '브리더' },
  { value: 'general', label: '일반 회원' },
] as const satisfies ReadonlyArray<{ value: UserType; label: string }>

export const VALID_USER_TYPES = USER_TYPE_OPTIONS.map(({ value }) => value)

export const isValidUserType = (type: string): type is UserType =>
  VALID_USER_TYPES.includes(type as UserType)

export interface StepConfig {
  id: StepId
  label: string
}

export const ONBOARDING_STEPS = {
  general: [
    { id: 'profile', label: '계정 인증' },
    { id: 'info', label: '프로필' },
    { id: 'survey', label: '입양 준비' },
    { id: 'complete', label: '가입완료' },
  ],
  breeder: [
    { id: 'animal-select', label: '동물 선택' },
    { id: 'profile', label: '계정 인증' },
    { id: 'kennel-info', label: '브리더 정보' },
    { id: 'documents', label: '브리더 인증' },
    { id: 'complete', label: '가입완료' },
  ],
} satisfies Record<UserType, StepConfig[]>

export const isStepForUser = (type: UserType, step: string): step is StepId =>
  ONBOARDING_STEPS[type].some(({ id }) => id === step)
