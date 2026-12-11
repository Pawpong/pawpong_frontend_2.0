import type { CommunityPetType } from './CommunityTypes'

export type WantedPostGender = 'any' | 'male' | 'female'
export type WantedPostTiming = 'now' | 'within_1_month' | 'within_3_months' | 'any'
/** shared/config REGION_GROUPS 의 value + any(전국) */
export type WantedPostRegion = 'capital' | 'central' | 'south' | 'any'
export type WantedPostExperience = 'first' | 'experienced'
export type WantedPostStatus = 'open' | 'adopted'

/** 분양 희망 글 작성·수정 값 (POST /v2/wanted-posts, PATCH /v2/wanted-posts/{id}) */
export interface WantedPostRequest {
  /** 연락처는 서버가 가려서 저장한다. 제목 도입 전 글은 비어 있어 품종으로 제목을 만든다 */
  title: string
  petType: CommunityPetType
  /** 비어 있으면 품종 상관없음 */
  breeds: string[]
  gender: WantedPostGender
  timing: WantedPostTiming
  regionGroup: WantedPostRegion
  experience: WantedPostExperience
  /** 연락처는 서버가 가려서 저장한다 */
  intro: string
}

/**
 * 분양 희망 글. 글쓴이 id·닉네임은 내려오지 않는다 — 닉네임으로 채팅 검색해 인증 없이 연락하는 길을 막는다.
 * 연락은 글 id 로만 하고, 이름은 채팅방이 열린 뒤에 보인다
 */
export interface WantedPost extends WantedPostRequest {
  id: string
  status: WantedPostStatus
  /** 연락한 브리더 수 */
  contactCount: number
  createdAt: string
  isMine: boolean
}

export interface WantedPostListParams {
  petType?: CommunityPetType
  regionGroup?: WantedPostRegion
  /** 글 제목과 소개 검색어 */
  keyword?: string
  /** 고른 품종 — 이 중 하나라도 찾는 글 (품종 상관없음 글도 함께) */
  breeds?: string[]
}
