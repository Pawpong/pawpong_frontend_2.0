import { REGION_GROUPS } from '@/shared/config'
import { petTypeToCategory } from '@/shared/lib/petCategory'
import { CATEGORY_LABEL } from '@/shared/types'
import type {
  CommunityPetType,
  WantedPostExperience,
  WantedPostGender,
  WantedPostRegion,
  WantedPostRequest,
  WantedPostTiming,
} from '@/shared/types'

type Option<Value extends string> = { value: Value; label: string }

// 작성 폼의 선택지와 카드·상세의 표시 문구가 같은 목록을 쓴다
const petTypeOption = (value: CommunityPetType): Option<CommunityPetType> => ({
  value,
  label: CATEGORY_LABEL[petTypeToCategory(value)],
})

export const WANTED_POST_PET_TYPES = [
  petTypeOption('dog'),
  petTypeOption('cat'),
  petTypeOption('reptile'),
]

export const WANTED_POST_GENDERS: Option<WantedPostGender>[] = [
  { value: 'any', label: '상관없어요' },
  { value: 'male', label: '수컷' },
  { value: 'female', label: '암컷' },
]

export const WANTED_POST_TIMINGS: Option<WantedPostTiming>[] = [
  { value: 'now', label: '바로' },
  { value: 'within_1_month', label: '1개월 안' },
  { value: 'within_3_months', label: '3개월 안' },
  { value: 'any', label: '상관없어요' },
]

// 전국 글은 어느 지역으로 걸러도 함께 나온다 (서버가 거른다)
export const WANTED_POST_REGIONS: Option<WantedPostRegion>[] = [
  { value: 'any', label: '전국' },
  ...REGION_GROUPS.map(({ value, label }) => ({ value, label })),
]

export const WANTED_POST_EXPERIENCES: Option<WantedPostExperience>[] = [
  { value: 'first', label: '처음이에요' },
  { value: 'experienced', label: '키워 봤어요' },
]

const labelOf = <Value extends string>(options: Option<Value>[], value: Value) =>
  options.find((option) => option.value === value)?.label ?? value

/** 분양 희망 글 값 → 화면 문구 */
export const toWantedPostLabels = (post: WantedPostRequest) => {
  const petType = labelOf(WANTED_POST_PET_TYPES, post.petType)
  return {
    title: post.title || `${post.breeds.join(', ') || petType} 가족을 찾아요`,
    petType,
    breeds: post.breeds.join(', ') || '상관없어요',
    gender: labelOf(WANTED_POST_GENDERS, post.gender),
    timing: labelOf(WANTED_POST_TIMINGS, post.timing),
    region: labelOf(WANTED_POST_REGIONS, post.regionGroup),
    experience: labelOf(WANTED_POST_EXPERIENCES, post.experience),
  }
}
