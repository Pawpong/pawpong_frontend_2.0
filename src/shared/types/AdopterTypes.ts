import type { ActivityLevelSummary } from './ApiTypes'
/**
 * 입양자 관련 타입 정의
 * 출처: adopter.ts, review.ts (입양자 후기)
 */

import type { AuthProvider } from './BreederTypes'
import type { PaginationResponse } from './ApiTypes'

// ==================== 프로필 ====================

/**
 * 온보딩 조사 양식(상담 사전 정보) 답변.
 * 서버가 답변이 하나도 없으면 프로필 응답에서 null 로 내려주므로, 이 값으로
 * '다음에 작성하기'로 건너뛴 입양자인지 판별한다.
 */
export interface AdopterCounselProfile {
  selfIntroduction?: string
  dailyAbsenceHours?: string
  livingSpaceDescription?: string
  counselPrivacyAgreedAt?: string
}

export interface AdopterProfileDto {
  adopterId: string
  emailAddress: string
  nickname: string
  phoneNumber?: string
  profileImageFileName?: string
  accountStatus: string
  authProvider: AuthProvider
  marketingAgreed: boolean
  /** 조사 양식을 건너뛴 경우 null */
  counselDefaultProfile: AdopterCounselProfile | null
  createdAt: string
  updatedAt: string
}

/** 입양자 공개 프로필 (유저홈) */
export interface AdopterPublicProfile {
  userId: string
  nickname: string
  profileImageUrl?: string
  bio: string
  bpm: number
  followerCount: number
  /** 내가 팔로우하는 수 */
  followingCount: number
  isFollowing: boolean
  /** 공개 활동 레벨 — 응답에 함께 실려 온다. 레벨 공개가 꺼져 있거나 공개 조건이 아니면 null */
  level?: ActivityLevelSummary | null
}

export interface AdopterProfileUpdateRequest {
  name?: string
  phone?: string
  profileImage?: string
  marketingConsent?: boolean
  /** 상담 사전 정보(공통 신청서) — 넘긴 필드만 부분 수정된다. 동의 시각은 서버가 보존한다 */
  counselDefaultProfile?: Omit<AdopterCounselProfile, 'counselPrivacyAgreedAt'>
}

export interface AdopterProfileUpdateDto {
  adopterId: string
  updatedFields: string[]
  message: string
}

// ==================== 회원 탈퇴 ====================

/** 입양자 회원 탈퇴 사유 */
export enum WithdrawReason {
  ALREADY_ADOPTED = 'already_adopted',
  NO_SUITABLE_PET = 'no_suitable_pet',
  ADOPTION_FEE_BURDEN = 'adoption_fee_burden',
  UNCOMFORTABLE_UI = 'uncomfortable_ui',
  PRIVACY_CONCERN = 'privacy_concern',
  OTHER = 'other',
}

export interface AccountDeleteRequest {
  reason: WithdrawReason
  otherReason?: string
}

export interface AccountDeleteResponse {
  adopterId: string
  deletedAt: string
  message: string
}

// ==================== 즐겨찾기 ====================

export interface FavoriteItemDto {
  breederId: string
  breederName: string
  profileImage?: string
  representativePhotos?: string[]
  petType?: string
  location: string
  specialization?: string[]
  averageRating: number
  totalReviews: number
  priceRange?: {
    min: number
    max: number
    display: string
  }
  availablePets?: number
  addedAt: string
  isActive?: boolean
}

export type FavoritesListResponseDto = PaginationResponse<FavoriteItemDto>

export interface FavoriteAddResponseDto {
  message: string
}

export interface FavoriteRemoveResponseDto {
  message: string
}

// ==================== 입양자가 작성한 후기 ====================

/**
 * 입양자가 작성한 후기 아이템
 * @중복제거 - adopter.ts의 ReviewCreateResponseDto + review.ts의 MyReviewItemDto 통합
 *   (review.ts는 목록용, adopter.ts는 작성 응답용 — 구조가 달라 별도 유지)
 */
export interface MyReviewItemDto {
  reviewId: string
  applicationId: string | null
  breederId: string | null
  breederNickname: string
  breederProfileImage: string | null
  breedingPetType: string
  content: string
  reviewType: string
  writtenAt: string
}

export interface MyReviewDetailDto extends MyReviewItemDto {
  isVisible: boolean
}

/** 후기 작성 요청
 * @중복제거 - adopter.ts의 ReviewCreateRequestDto + review.ts의 ReviewCreateRequest 동일 구조
 */
export interface ReviewCreateRequest {
  applicationId: string
  reviewType: 'consultation' | 'adoption'
  content: string
}

/** 후기 작성 응답 (adopter.ts) */
export interface ReviewCreateResponseDto {
  reviewId: string
  applicationId: string
  breederId: string
  reviewType: string
  writtenAt: string
}
