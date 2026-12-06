import type { AdoptionDetailDto, PetStatus } from '@/shared/types'

// 신청할 수 없는 분양 상태의 안내 — 여기 없는 상태(신청 가능·처음 보는 값)는 신청서를 연다.
// 객체 대신 Map: 서버가 'toString' 같은 값을 보내도 객체 기본 속성을 문구로 오판하지 않는다
const UNAVAILABLE_MESSAGE = new Map<PetStatus, string>([
  ['adopted', '분양이 완료된 개체예요.'],
  ['reserved', '예약 중인 개체예요.'],
])

export interface ApplyBlock {
  message: string
  href: string
  label: string
}

/**
 * 신청할 수 없는 사유 — 상세 화면의 신청 버튼과 같은 순서·문구.
 * 같은 개체에 이미 신청했으면 상태와 상관없이 내 신청서로 보낸다(가는 곳이 달라 먼저 본다).
 */
export const blockOf = (detail: AdoptionDetailDto): ApplyBlock | null => {
  if (detail.myApplicationId)
    return {
      message: '이미 신청한 개체예요.',
      href: `/activity/applications/${detail.myApplicationId}`,
      label: '내 신청서 보기',
    }
  const message = UNAVAILABLE_MESSAGE.get(detail.status)
  return message
    ? { message, href: `/adoption/${detail.listingId}`, label: '분양글로 돌아가기' }
    : null
}
