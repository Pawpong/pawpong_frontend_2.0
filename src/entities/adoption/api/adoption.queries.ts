import {
  createQuery,
  createInfiniteQuery,
  STALE_TIME,
  toUnavailable,
  type AuthReadSession,
} from '@/shared/api'
import type { CommunityPetType, PetStatus, AdoptionSortType } from '@/shared/types'
import {
  getAdoptionList,
  getPopularAdoptions,
  getAdoptionDetail,
  getMyFavoriteAdoptions,
  getMyAdoptedPets,
} from './adoption.api'

export const adoptionQueries = {
  all: () => ['adoption'] as const,

  list: (
    sort: AdoptionSortType = 'latest',
    petType?: CommunityPetType,
    status?: PetStatus,
    keyword?: string,
    pageSize = 15,
  ) =>
    createInfiniteQuery({
      queryKey: [...adoptionQueries.all(), 'list', sort, petType, status, keyword, pageSize],
      queryFn: (page) => getAdoptionList({ sort, petType, status, keyword, page, pageSize }),
      staleTime: STALE_TIME.DEFAULT,
    }),

  breederPets: (breederId: string, excludePetId?: string, pageSize = 15, status?: PetStatus) =>
    createInfiniteQuery({
      queryKey: [
        ...adoptionQueries.all(),
        'breederPets',
        breederId,
        excludePetId,
        pageSize,
        status,
      ],
      queryFn: (page) => getAdoptionList({ breederId, excludePetId, status, page, pageSize }),
      enabled: !!breederId,
      staleTime: STALE_TIME.DEFAULT,
    }),

  popular: (petType?: CommunityPetType, limit = 3) =>
    createQuery({
      queryKey: [...adoptionQueries.all(), 'popular', petType, limit],
      queryFn: () => getPopularAdoptions({ petType, limit }),
      staleTime: STALE_TIME.DEFAULT,
    }),

  detail: (petId: string) =>
    createQuery({
      queryKey: [...adoptionQueries.all(), 'detail', petId],
      // 없는 분양글·형식이 틀린 ID 는 400 (404 도 함께 허용)
      queryFn: () => getAdoptionDetail(petId).catch(toUnavailable([400, 404])),
      enabled: !!petId,
      staleTime: STALE_TIME.DEFAULT,
    }),

  // 신청 화면이 들어올 때 한 번만 받는 상세 — 캐시를 남기지 않아(gcTime 0) 들어올 때마다 서버의 최신 응답으로 판단한다.
  // 상세 캐시를 같이 쓰면 예전 응답이나 캐시를 고친 값으로 신청서를 열 수 있다.
  // 내 신청 정보(myApplicationId)가 실려 계정마다 나눈다 — 다른 탭에서 계정을 바꿔도 앞 계정의 응답을 쓰지 않는다
  applyCheck: (petId: string, session: AuthReadSession | null) => ({
    queryKey: [...adoptionQueries.all(), 'apply-check', petId, session?.scope ?? 'guest'] as const,
    queryFn: () => getAdoptionDetail(petId).catch(toUnavailable([400, 404])),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  }),

  myFavoritesAll: () => [...adoptionQueries.all(), 'myFavorites'] as const,

  myFavorites: (status?: PetStatus, pageSize = 15) =>
    createInfiniteQuery({
      queryKey: [...adoptionQueries.myFavoritesAll(), status, pageSize],
      queryFn: (page) => getMyFavoriteAdoptions({ status, page, pageSize }),
      staleTime: STALE_TIME.DEFAULT,
    }),

  favoritesPage: (status: PetStatus | undefined, page: number, pageSize = 15) =>
    createQuery({
      queryKey: [...adoptionQueries.all(), 'favoritesPage', status, page, pageSize],
      queryFn: () => getMyFavoriteAdoptions({ status, page, pageSize }),
      staleTime: STALE_TIME.REALTIME,
    }),

  myAdopted: (pageSize = 15) =>
    createInfiniteQuery({
      queryKey: [...adoptionQueries.all(), 'myAdopted', pageSize],
      queryFn: (page) => getMyAdoptedPets({ page, pageSize }),
      staleTime: STALE_TIME.DEFAULT,
    }),
}
