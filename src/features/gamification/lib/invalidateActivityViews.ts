import type { QueryClient } from '@tanstack/react-query'
import { adopterQueries } from '@/entities/adopter'
import { adoptionQueries } from '@/entities/adoption'
import { breederQueries } from '@/entities/breeder'
import { communityQueries } from '@/entities/community'
import { profileQueries } from '@/entities/profile'

/**
 * 레벨·대표 배지는 사용자 정보 응답(내 프로필·즐겨찾기·남의 홈·분양 상세·탐색·커뮤니티 작성자)에 실려 온다.
 * 활동이 바뀌면 그 응답들을 한 번에 다시 받게 한다 — 보고 있는 화면은 바로, 나머지는 다음에 열 때.
 */
export const invalidateActivityViews = (client: QueryClient) =>
  Promise.all(
    [
      profileQueries.all(),
      communityQueries.all(),
      breederQueries.all(),
      adopterQueries.all(),
      adoptionQueries.all(),
    ].map((queryKey) => client.invalidateQueries({ queryKey })),
  )
