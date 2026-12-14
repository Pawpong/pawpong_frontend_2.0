import type { ActivityLevelSummary } from './ApiTypes'
/**
 * 브리더 관련 타입 정의
 * 출처: breeder.ts, breeder-management.ts (중복 통합)
 */

// ==================== 공통 리터럴 타입 ====================

export type AuthProvider = 'local' | 'google' | 'kakao' | 'naver' | 'apple'

export type BreederVerificationStatus =
  'pending' | 'reviewing' | 'approved' | 'rejected' | 'not_submitted'

export type PetGender = 'male' | 'female'

export type PetStatus = 'available' | 'reserved' | 'adopted'

export type BreederPetType = 'dog' | 'cat' | 'reptile'

// ==================== 공통 서브타입 ====================

export interface BreederLocationDto {
  cityName: string
  districtName: string
  detailAddress?: string
}

/** 분양 가격 표시 방식 — 서버 PriceDisplayType */
export type BreederPriceDisplay = 'not_set' | 'consultation' | 'range'

export interface BreederPriceRangeDto {
  minPrice: number
  maxPrice: number
  display?: BreederPriceDisplay
}

/** 가격대 수정 요청 — 조회(minPrice/maxPrice)와 필드명이 다르다 (서버 PriceRangeUpdateDto) */
export interface BreederPriceRangeUpdateDto {
  minimumPrice: number
  maximumPrice: number
  display?: BreederPriceDisplay
}

export interface BreederDocumentDto {
  type: string
  url: string
  fileName?: string
  originalFileName?: string
  uploadedAt?: string
}

// ==================== 브리더 프로필 ====================

export interface BreederProfileInfoDto {
  profileDescription: string
  locationInfo: BreederLocationDto
  profilePhotos: string[]
  priceRangeInfo: BreederPriceRangeDto
  specializationAreas: string[]
  experienceYears?: number
}

export interface BreederStatsDto {
  totalApplicationCount: number
  completedAdoptionCount: number
  averageRatingScore: number
  totalReviewCount: number
  profileViewCount: number
}

export interface BreederVerificationDto {
  status: BreederVerificationStatus
  plan?: string
  submittedAt?: string
  reviewedAt?: string
  rejectionReason?: string
  documents?: BreederDocumentDto[]
}

/** 인증 서류 업로드 응답 (POST /breeder-management/verification/upload) */
export interface UploadedVerificationDocumentDto {
  type: string
  url: string
  fileName: string
  size: number
  originalFileName?: string
}

export interface UploadVerificationDocumentsResponse {
  count: number
  documents: UploadedVerificationDocumentDto[]
}

/** 인증 서류 제출 요청 (POST /breeder-management/verification/submit) */
export interface SubmitVerificationDocumentsRequest {
  documents: Array<{
    type: string
    fileName: string
    originalFileName?: string
  }>
  submittedByEmail?: boolean
}

export interface VerificationSubmitResponse {
  message: string
}

/** 번호 인증 요청 (POST /breeder-management/verification/public-verify) — '-'·공백은 서버가 지운다 */
export interface VerifyBreederByPublicDataRequest {
  permitNumber: string
  businessNumber: string
  representativeName: string
  /** 개업일자 YYYY-MM-DD 또는 YYYYMMDD */
  openedAt: string
}

/** 번호 인증 결과 — approved 면 서버가 인증 완료로 저장했다. 화면에 쓰는 필드만 둔다 */
export interface VerifyBreederByPublicDataResponse {
  animalProduction: {
    status: 'active' | 'suspended' | 'closed' | 'revoked' | 'other' | 'not_found' | 'unavailable'
    statusName: string | null
    businessName: string | null
    permittedAt: string | null
  }
  business: {
    status: 'active' | 'suspended' | 'closed' | 'not_registered' | 'unavailable'
    statusName: string | null
    identityMatched: boolean | null
  } | null
  approved: boolean
}

// ==================== 반려동물 ====================

/** 반려동물 공통 베이스 */
interface PetBase {
  name: string
  breed: string
  gender: PetGender
  birthDate: string
  description?: string
}

/** 등록 요청: 부모 동물 (POST /breeder-management/parent-pets) */
export interface ParentPetAddRequest extends PetBase {
  photoFileName?: string
  photos?: string[]
}

/** 수정 요청: 부모 동물 (PATCH) — 전 필드 선택 */
export type ParentPetUpdateRequest = Partial<ParentPetAddRequest>

/** 공개 프로필용 부모 동물 요약 */
export type ParentPetSummaryDto = Pick<
  MyPetItemDto,
  'petId' | 'name' | 'breed' | 'gender' | 'birthDate' | 'photos'
> & { photoFileName?: string }

/** 공개 프로필용 분양 동물 요약 */
export type AvailablePetSummaryDto = Pick<
  MyPetItemDto,
  'petId' | 'name' | 'breed' | 'gender' | 'birthDate' | 'price' | 'status' | 'photos'
>

/** 내 동물 목록 아이템 (브리더 관리) */
export interface MyPetItemDto {
  petId: string
  name: string
  breed: string
  breedKo: string
  birthDate: string
  gender: PetGender
  price: number
  status: PetStatus
  photos: string[]
  applicationCount: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

// ==================== 브리더 프로필 응답 ====================

/** GET /breeder/{id}/reviews 의 BreederReviewItemDto. 별점·사진은 스펙에 없다. */
export interface PublicReviewDto {
  reviewId: string
  applicationId: string
  adopterName: string
  petName?: string
  content: string
  writtenAt: string
  type: 'consultation' | 'adoption'
  replyContent?: string | null
  replyWrittenAt?: string | null
  replyUpdatedAt?: string | null
}

/** 브리더 상세 프로필 응답 (공개/내 프로필 공통) */
export interface BreederProfileResponseDto {
  breederId: string
  breederName: string
  breederEmail: string
  breederPhone?: string
  authProvider?: AuthProvider
  /** 가입 때 고른 분양 동물 (가입 DTO animal) — 수정 API 없음 */
  petType?: BreederPetType
  marketingAgreed?: boolean
  /** 상담 신청 알림톡 수신 동의 (서버 기본 true) */
  consultationAgreed?: boolean
  /** 케어하는 품종 (최대 5개) — profileInfo 가 아닌 루트에 온다 */
  breeds?: string[]
  profileImageFileName?: string
  profileInfo: BreederProfileInfoDto
  parentPetInfo: ParentPetSummaryDto[]
  availablePetInfo: AvailablePetSummaryDto[]
  reviewInfo: PublicReviewDto[]
  statsInfo: BreederStatsDto
  verificationInfo: BreederVerificationDto
}

/** 브리더 공개 프로필 (브리더홈) */
export interface BreederPublicProfile {
  breederId: string
  nickname: string
  profileImageUrl?: string
  bio: string
  longDescription?: string
  bpm: number
  followerCount: number
  /** 이 브리더가 팔로우 중인 수 (즐겨찾기와 별개) */
  followingCount: number
  plan: 'basic' | 'pro'
  businessLocation: {
    city: string
    district: string
    address?: string
  }
  /** 공개 프로필의 대표사진 목록 (최대 4장) */
  representativePhotos?: string[]
  isFavorited: boolean
  /** 로그인 사용자가 이 브리더를 팔로우 중인지 (비로그인/본인 조회는 false) */
  isFollowing: boolean
  /** 공개 활동 레벨 — 응답에 함께 실려 온다. 레벨 공개가 꺼져 있거나 공개 조건이 아니면 null */
  level?: ActivityLevelSummary | null
}

/** 브리더 프로필 수정 요청 — Partial<BreederProfileInfoDto> 기반 */
/** 브리더 프로필 수정 요청 (PATCH /breeder-management/profile) — 넘긴 필드만 바뀐다 */
export interface ProfileUpdateRequestDto {
  profileDescription?: string
  locationInfo?: BreederLocationDto
  profilePhotos?: string[]
  priceRangeInfo?: BreederPriceRangeUpdateDto
  specializationTypes?: BreederPetType[]
  breeds?: string[]
  experienceYears?: number
  profileImage?: string
  marketingAgreed?: boolean
  consultationAgreed?: boolean
}

/** 브리더 프로필 수정 응답 */
export interface BreederProfileUpdateResponseDto {
  breederId: string
  updatedFields: string[]
  message: string
}

// ==================== 브리더 카드 (탐색/검색) ====================

export interface Breeder {
  breederId: string
  breederName: string
  petType: BreederPetType
  location: string
  mainBreed: string
  specializationTypes?: string[]
  isAdoptionAvailable: boolean
  priceRange?: {
    min: number
    max: number
    display: string
  }
  favoriteCount: number
  isFavorited: boolean
  representativePhotos: string[]
  profileImage?: string
  totalReviews: number
  averageRating: number
  createdAt: string
  /** 공개 활동 레벨 — 탐색 목록에서만 온다. 레벨 공개가 꺼져 있거나 공개 조건이 아니면 null */
  level?: ActivityLevelSummary | null
}

export interface SearchBreederParams {
  petType?: BreederPetType
  /** 검색어 — 브리더명/품종/지역 부분 일치 */
  keyword?: string
  dogSize?: string[]
  catFurLength?: string[]
  breeds?: string[]
  province?: string[]
  city?: string[]
  isAdoptionAvailable?: boolean
  sortBy?: 'latest' | 'favorite' | 'review' | 'price_asc' | 'price_desc'
  page?: number
  limit?: number
}

// ==================== 브리더 대시보드 ====================

export interface DashboardResponseDto {
  breederId: string
  breederName: string
  verificationStatus: string
  stats: {
    totalReviews: number
    averageRating: number
    totalApplications: number
    pendingApplications: number
    totalPets: number
    availablePets: number
  }
  recentApplications: Array<{
    applicationId: string
    adopterName: string
    petName?: string
    status: string
    appliedAt: string
  }>
  recentReviews: Array<{
    reviewId: string
    adopterName: string
    rating: number
    comment: string
    createdAt: string
  }>
}

// ==================== 개체 등록/수정 응답 ====================

export interface PetAddResponse {
  petId: string
  message: string
}

export interface PetMessageResponse {
  message: string
}

// ==================== 브리더 후기 (브리더 수신) ====================

/** 내게 달린 후기 목록 아이템 (GET /breeder-management/my-reviews) */
export interface BreederMyReviewItem {
  reviewId: string
  adopterId: string
  adopterName: string
  /** 서버 매퍼가 아직 '' 로 고정해 보낸다 (후기에 반려동물 연결이 없음) */
  petName?: string
  /** 별점 기능 미구현 — 서버 매퍼가 0 고정. 화면에 노출하지 말 것 */
  rating: number
  petHealthRating?: number
  communicationRating?: number
  content: string
  /** 서버 매퍼가 아직 [] 로 고정해 보낸다 */
  photos?: string[]
  writtenAt: string
  type?: 'adoption' | 'consultation'
  isVisible: boolean
  reportCount?: number
  replyContent?: string
  replyWrittenAt?: string
  replyUpdatedAt?: string
}

/** 내 후기 목록 조회 파라미터 */
export interface MyReviewsParams {
  visibility?: string
  page?: number
  limit?: number
}

/** 후기 답글 요청 (POST/PATCH reviews/{reviewId}/reply) */
export interface ReviewReplyRequest {
  content: string
}

export interface ReviewReplyResponseDto {
  reviewId: string
  replyContent: string
  replyWrittenAt: string
  replyUpdatedAt?: string
}

export interface ReviewReplyDeleteResponseDto {
  reviewId: string
  message: string
}

// ==================== 입양 신청 폼 (간소화) ====================

/** 간소화 신청 폼 수정 요청 (PATCH /breeder-management/application-form/simple) */
export interface SimpleApplicationFormUpdateRequest {
  questions: Array<{ question: string }>
}

export interface CustomQuestionDto {
  id: string
  type: string
  label: string
  required: boolean
  options?: string[]
  placeholder?: string
  order: number
  isStandard: boolean
}

export interface SimpleApplicationFormUpdateResponse {
  message: string
  customQuestions: CustomQuestionDto[]
  totalQuestions: number
}

// ==================== 회원 탈퇴 ====================

export type BreederAccountDeleteReason =
  | 'no_inquiry'
  | 'time_consuming'
  | 'verification_difficult'
  | 'policy_mismatch'
  | 'uncomfortable_ui'
  | 'other'

export interface BreederAccountDeleteRequest {
  reason: BreederAccountDeleteReason
  otherReason?: string
}

export interface BreederAccountDeleteResponse {
  breederId: string
  deletedAt: string
  message: string
}
