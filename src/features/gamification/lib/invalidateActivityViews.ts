import { hashKey, type QueryClient } from '@tanstack/react-query'
import { adopterQueries } from '@/entities/adopter'
import { adoptionQueries } from '@/entities/adoption'
import { breederQueries } from '@/entities/breeder'
import { communityQueries } from '@/entities/community'
import { profileQueries } from '@/entities/profile'
import type { ActivityView } from '@/entities/gamification'
import type { ActivityLevelSummary } from '@/shared/types'

/**
 * 레벨·대표 배지는 사용자 정보 응답(내 프로필·즐겨찾기·남의 홈·분양 상세·탐색·커뮤니티 작성자)에 실려 온다.
 * 활동이 바뀌면 그 응답들을 한 번에 다시 받게 한다 — 보고 있는 화면은 바로, 나머지는 다음에 열 때.
 */
export const invalidateActivityViews = (
  client: QueryClient,
  /** 방금 내 프로필을 새로 받은 경로(일반 저장 뒤)는 그 키만 빼 두 번 받지 않는다 */
  { keepMe = false }: { keepMe?: boolean } = {},
) => {
  const meHash = keepMe ? hashKey(profileQueries.me().queryKey) : undefined
  return Promise.all(
    [
      profileQueries.all(),
      communityQueries.all(),
      breederQueries.all(),
      adopterQueries.all(),
      adoptionQueries.all(),
    ].map((queryKey) =>
      client.invalidateQueries({
        queryKey,
        predicate: (query) => query.queryHash !== meHash,
      }),
    ),
  )
}

type LevelLike = ActivityLevelSummary | null | undefined
const sameLevel = (a: LevelLike, b: LevelLike) => a?.value === b?.value && a?.family === b?.family
const myLevel = (client: QueryClient) =>
  client.getQueryData(profileQueries.me().queryKey)?.activity?.level

/**
 * 내 점수가 바뀌는 저장(글·댓글·분양글·프로필·출품) 뒤: 내 프로필만 한 번 받아 레벨이 실제로 바뀐 경우에만
 * 공통 갱신을 탄다. 매번 공통 갱신을 하면 저장 한 번에 보고 있는 피드의 모든 페이지를 다시 받는다.
 * ponytail: 백엔드 재계산은 큐로 돌아 이때 받은 레벨이 아직 예전 값일 수 있다 — 다음에 내 프로필을 받을 때 맞춰진다.
 */
export const refreshAfterActivity = async (client: QueryClient) => {
  const before = client.getQueryData(profileQueries.me().queryKey)
  // 내 프로필을 받은 적이 없으면(비로그인) 비교할 레벨도 없다
  if (!before) return
  const after = await client.fetchQuery({ ...profileQueries.me(), staleTime: 0 }).catch(() => null)
  if (after && !sameLevel(before.activity?.level, after.activity?.level))
    await invalidateActivityViews(client, { keepMe: true })
}

/**
 * 나의 활동 진입·포커스 때 동기화 결과로 레벨이나 대표 배지가 바뀐 경우에만 공통 갱신을 탄다.
 * ponytail: 첫 진입은 이전 화면 값이 없어 대표 배지 비교를 건너뛴다(대표 배지는 저장할 때 따로 갱신).
 */
export const refreshIfActivityChanged = (
  client: QueryClient,
  synced: ActivityView,
  previous: ActivityView | undefined,
) => {
  const badgesChanged = !!previous && previous.displayBadges.join() !== synced.displayBadges.join()
  if (badgesChanged || !sameLevel(myLevel(client), synced.level))
    void invalidateActivityViews(client)
}
