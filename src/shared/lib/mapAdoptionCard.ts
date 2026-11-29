import type { AdoptionListingCard, AdoptionPetCard } from '@/shared/types'
import { formatDate } from '@/shared/lib/formatDate'
import { formatBirthDate } from '@/shared/lib/formatBirthDate'
import { petTypeToCategory } from '@/shared/lib/petCategory'

const toAdoptionListingCard = (c: AdoptionPetCard): AdoptionListingCard => ({
  listingId: c.petId,
  name: c.name,
  gender: c.gender,
  birthDateText: formatBirthDate(c.birthDate),
  // 사진이 없으면 빈 문자열 그대로 넘긴다 — 카드가 목업 사진 대신 홈과 같은 paw 폴백을 그린다
  thumbnailUrl: c.primaryPhotoUrl || c.photoUrls?.[0] || '',
  status: c.status,
  category: petTypeToCategory(c.petType),
  inquiryCount: c.inquiryCount,
  favoriteCount: c.favoriteCount,
  viewCount: c.viewCount,
  isFavorited: c.isFavorited,
  isPopular: c.isPopular,
  postedAt: formatDate(c.createdAt),
})

// 쿼리 캐시의 원본은 바꾸지 않고 바뀔 땐 새 객체로 온다. 같은 원본이면 같은 카드 객체를 돌려줘
// 무한 스크롤에 새 페이지가 붙어도 기존 카드(memo)가 다시 그려지지 않게 한다. 결과도 고치지 말고 펼쳐 써야 한다.
const cache = new WeakMap<AdoptionPetCard, AdoptionListingCard>()

/** v2 입양 목록/인기 API 카드(AdoptionPetCard) → 탐색 그리드 뷰모델(AdoptionListingCard) */
export const mapAdoptionCard = (c: AdoptionPetCard): AdoptionListingCard => {
  let card = cache.get(c)
  if (!card) {
    card = toAdoptionListingCard(c)
    cache.set(c, card)
  }
  return card
}
