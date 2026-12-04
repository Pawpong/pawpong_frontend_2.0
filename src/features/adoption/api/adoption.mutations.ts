'use client'

import { useEffect, useRef } from 'react'
import {
  useMutation,
  useQueryClient,
  type InfiniteData,
  type QueryKey,
} from '@tanstack/react-query'
import { adoptionQueries } from '@/entities/adoption'
import { patchCachedItem } from '@/shared/lib/patchCachedItem'
import { postStackChange, subscribeStackChanges } from '@/shared/lib/nativeStack'
import type {
  AdoptionFavoriteResponse,
  AdoptionPetCard,
  CreateAdoptionApplicationRequest,
  PaginationInfo,
  PaginationResponse,
  PetStatus,
} from '@/shared/types'
import {
  addAdoptionFavorite,
  removeAdoptionFavorite,
  createAdoptionApplication,
} from './adoption.api'

/** 관심 캐시 패치에 필요한 공통 필드 — 목록 카드와 상세가 함께 가진다(AdoptionPetDetail extends AdoptionPetCard) */
interface FavoritablePet {
  petId: string
  isFavorited: boolean
  favoriteCount: number
}

const isFavoritablePet = (value: unknown): value is FavoritablePet =>
  typeof value === 'object' &&
  value !== null &&
  'petId' in value &&
  'isFavorited' in value &&
  'favoriteCount' in value

/** adoption 캐시 안의 특정 펫만 갈아끼운다. */
const patchAdoptionCache = (
  data: unknown,
  petId: string,
  patch: (pet: FavoritablePet) => FavoritablePet,
): unknown =>
  patchCachedItem(data, (value) =>
    isFavoritablePet(value) && value.petId === petId ? patch(value) : value,
  )

const findAdoptionPet = (data: unknown, petId: string) => {
  const found: FavoritablePet[] = []
  patchAdoptionCache(data, petId, (pet) => {
    found.push(pet)
    return pet
  })
  return found.at(0)
}

type FavoritePages = InfiniteData<PaginationResponse<AdoptionPetCard>, number>

interface FavoriteCacheTarget {
  queryKey: QueryKey
  status?: PetStatus
  page: number
  pageSize: number
  hasNextPage: boolean
}

const isPetStatus = (value: unknown): value is PetStatus =>
  value === 'available' || value === 'reserved' || value === 'adopted'

// myFavorites 키는 [...myFavoritesAll(), status, pageSize] 구조라 status는 프리픽스 바로 뒤에 온다
const getFavoriteStatus = (queryKey: QueryKey): PetStatus | undefined => {
  const status = queryKey[adoptionQueries.myFavoritesAll().length]
  return isPetStatus(status) ? status : undefined
}

const containsFavorite = (data: FavoritePages, petId: string) =>
  data.pages.some((page) => page.items.some((item) => item.petId === petId))

/** 관심목록에서 항목과 총 개수만 낙관적으로 제거한다. 나머지 pagination은 서버 응답으로 확정한다. */
const removeFromFavoritePages = (data: FavoritePages | undefined, petId: string) => {
  if (!data || !containsFavorite(data, petId)) return data

  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      items: page.items.filter((item) => item.petId !== petId),
      pagination: {
        ...page.pagination,
        totalItems: Math.max(0, page.pagination.totalItems - 1),
      },
    })),
  }
}

/**
 * 해제 실패 시 빠졌던 항목 하나만 원래 자리(원래 앞에 있던 항목 뒤)에 되돌리고 총 개수도 1 되돌린다.
 * 그 사이 다른 항목이 빠졌거나 정리돼도 그 변경은 유지한다.
 */
const restoreToFavoritePages = (
  data: FavoritePages | undefined,
  previous: FavoritePages,
  petId: string,
) => {
  if (!data || containsFavorite(data, petId)) return data

  const pageIndex = previous.pages.findIndex((page) =>
    page.items.some((item) => item.petId === petId),
  )
  const previousItems = previous.pages[pageIndex]?.items ?? []
  const itemIndex = previousItems.findIndex((item) => item.petId === petId)
  const item = previousItems[itemIndex]
  if (!item || !data.pages[pageIndex]) return data

  const before = new Set(previousItems.slice(0, itemIndex).map((pet) => pet.petId))

  return {
    ...data,
    pages: data.pages.map((page, index) => {
      const pagination = { ...page.pagination, totalItems: page.pagination.totalItems + 1 }
      if (index !== pageIndex) return { ...page, pagination }

      const insertAt = page.items.findLastIndex((pet) => before.has(pet.petId)) + 1
      return { ...page, items: page.items.toSpliced(insertAt, 0, item), pagination }
    }),
  }
}

const syncFavoritePagination = (
  data: FavoritePages,
  pagination: Pick<PaginationInfo, 'totalItems' | 'totalPages'>,
): FavoritePages => ({
  ...data,
  pages: data.pages.map((page) => ({
    ...page,
    pagination: {
      ...page.pagination,
      totalItems: pagination.totalItems,
      totalPages: pagination.totalPages,
      hasNextPage: page.pagination.currentPage < pagination.totalPages,
    },
  })),
})

/** 부분 로드 목록의 마지막 페이지 한 건만 겹쳐 받아, 삭제로 앞으로 당겨진 항목을 보충한다. */
const mergeFavoriteBackfill = (
  data: FavoritePages,
  refreshedPage: PaginationResponse<AdoptionPetCard>,
  removedPetId: string,
): FavoritePages => {
  const knownIds = new Set(data.pages.flatMap((page) => page.items.map((item) => item.petId)))
  const additions = refreshedPage.items.filter(
    (item) => item.petId !== removedPetId && !knownIds.has(item.petId),
  )
  const refreshedIndex = data.pages.findIndex(
    (page) => page.pagination.currentPage === refreshedPage.pagination.currentPage,
  )
  const targetIndex = refreshedIndex >= 0 ? refreshedIndex : data.pages.length - 1

  return syncFavoritePagination(
    {
      ...data,
      pages: data.pages.map((page, index) =>
        index === targetIndex ? { ...page, items: [...page.items, ...additions] } : page,
      ),
    },
    refreshedPage.pagination,
  )
}

interface ToggleFavoriteVariables {
  petId: string
  nextFavorited: boolean
}

/**
 * 관심 등록/해제 mutation — 캐시를 직접 패치해 refetch 없이 즉시 반영한다.
 *
 * 예전에는 onSuccess에서 adoptionQueries.all()을 통째로 invalidate 했는데,
 * 하트 한 번에 list/popular/breederPets/detail이 전부 재요청됐다.
 * 지금은 onMutate에서 해당 펫만 갈아끼우고, onSettled는 refetchType 'none'으로
 * "다음 마운트 때 최신화" 표시만 남긴다. 관심목록이 부분 로드된 경우에만 삭제로
 * 앞으로 당겨진 항목을 채우기 위해 마지막 로드 페이지 한 건을 추가 조회한다.
 *
 * 등록/해제를 분리하지 않고 nextFavorited를 variables로 받는다.
 * 카드마다 호출되는 훅이라 mutation을 두 개 만들면 목록 하나에 observer가 2배로 붙는다.
 */
const useToggleFavoriteMutation = () => {
  const qc = useQueryClient()
  const scope = { queryKey: adoptionQueries.all() }
  const favoritesScope = { queryKey: adoptionQueries.myFavoritesAll() }

  return useMutation({
    mutationFn: ({ petId, nextFavorited }: ToggleFavoriteVariables) =>
      nextFavorited ? addAdoptionFavorite(petId) : removeAdoptionFavorite(petId),
    onMutate: async ({ petId, nextFavorited }) => {
      // 진행 중인 refetch가 낙관적 패치를 덮어쓰지 않도록 먼저 취소.
      // 단 최초 로딩(데이터 없음)까지 끊으면 재요청 없이 pending으로 남으므로 제외한다.
      await qc.cancelQueries({
        ...scope,
        predicate: (query) => query.state.data !== undefined,
      })
      const snapshot = qc.getQueriesData(scope)
      const favoriteSnapshot = nextFavorited ? [] : qc.getQueriesData<FavoritePages>(favoritesScope)
      const favoriteTargets = qc
        .getQueriesData<FavoritePages>({ ...favoritesScope, type: 'active' })
        .flatMap<FavoriteCacheTarget>(([queryKey, data]) => {
          if (!data || !containsFavorite(data, petId)) return []

          const lastPage = data.pages.at(-1)
          if (!lastPage) return []

          return [
            {
              queryKey,
              status: getFavoriteStatus(queryKey),
              page: lastPage.pagination.currentPage,
              pageSize: lastPage.pagination.pageSize,
              hasNextPage: lastPage.pagination.hasNextPage,
            },
          ]
        })
      qc.setQueriesData(scope, (data) =>
        patchAdoptionCache(data, petId, (pet) => ({
          ...pet,
          isFavorited: nextFavorited,
          // 멱등 API라 이미 같은 상태면 카운트를 건드리지 않는다
          favoriteCount:
            pet.isFavorited === nextFavorited
              ? pet.favoriteCount
              : pet.favoriteCount + (nextFavorited ? 1 : -1),
        })),
      )
      if (!nextFavorited) {
        qc.setQueriesData<FavoritePages>(favoritesScope, (data) =>
          removeFromFavoritePages(data, petId),
        )
      }
      return { snapshot, favoriteSnapshot, favoriteTargets }
    },
    // 오래된 스냅샷 전체로 덮으면 그 사이 성공한 다른 펫의 관심까지 지워진다. 이 펫의 변경분만 되돌린다.
    onError: (_error, { petId }, context) => {
      context?.favoriteSnapshot.forEach(([queryKey, previous]) => {
        if (previous) {
          qc.setQueryData<FavoritePages>(queryKey, (data) =>
            restoreToFavoritePages(data, previous, petId),
          )
        }
      })
      context?.snapshot.forEach(([queryKey, previous]) => {
        const original = findAdoptionPet(previous, petId)
        if (!original) return
        qc.setQueryData(queryKey, (data: unknown) =>
          patchAdoptionCache(data, petId, (pet) => ({
            ...pet,
            isFavorited: original.isFavorited,
            favoriteCount: original.favoriteCount,
          })),
        )
      })
    },
    // 서버가 확정 카운트를 돌려주므로 낙관적 ±1을 실제 값으로 교정
    onSuccess: async (result: AdoptionFavoriteResponse, { nextFavorited }, context) => {
      qc.setQueriesData(scope, (data) =>
        patchAdoptionCache(data, result.petId, (pet) => ({
          ...pet,
          favoriteCount: result.favoriteCount,
        })),
      )
      // 앱이 쌓은 아래 화면에도 서버가 확정한 최종 값을 남긴다
      postStackChange({
        kind: 'adoption-favorite',
        id: result.petId,
        isFavorited: nextFavorited,
        favoriteCount: result.favoriteCount,
      })

      if (nextFavorited) return

      await Promise.all(
        context.favoriteTargets.map(async (target) => {
          if (!target.hasNextPage) {
            qc.setQueryData<FavoritePages>(target.queryKey, (data) => {
              if (!data) return data

              const optimisticTotalItems = data.pages[0]?.pagination.totalItems ?? 0
              const totalPages =
                target.pageSize > 0 ? Math.ceil(optimisticTotalItems / target.pageSize) : 0

              return syncFavoritePagination(data, {
                totalItems: optimisticTotalItems,
                totalPages,
              })
            })
            return
          }

          const options = adoptionQueries.favoritesPage(target.status, target.page, target.pageSize)

          try {
            const refreshedPage = await qc.fetchQuery(options)
            qc.setQueryData<FavoritePages>(target.queryKey, (data) =>
              data ? mergeFavoriteBackfill(data, refreshedPage, result.petId) : data,
            )
          } catch {
            // 낙관적 제거는 유지하고, 다음 마운트에서 서버 상태를 다시 확인한다.
          } finally {
            // 화면이 읽지 않는 일회성 백필 캐시는 성공 여부와 관계없이 즉시 정리한다.
            qc.removeQueries({ queryKey: options.queryKey, exact: true })
          }
        }),
      )
    },
    onSettled: () => qc.invalidateQueries({ ...scope, refetchType: 'none' }),
  })
}

/**
 * 관심(좋아요) 토글 — 캐시가 단일 진실이라 로컬 state가 없다.
 * 낙관적 반영/롤백은 mutation의 캐시 패치가 담당하고, isFavorite은 호출부가 넘긴 쿼리 값이 그대로 흐른다.
 */
export const useToggleAdoptionFavorite = (petId: string, isFavorite: boolean) => {
  const { mutateAsync } = useToggleFavoriteMutation()
  const requestPending = useRef(false)

  return {
    isFavorite,
    toggleFavorite: () => {
      if (requestPending.current) return
      requestPending.current = true
      // mutation별 콜백은 화면이 숨겨지면 실행되지 않을 수 있어 Promise에서 해제한다.
      void mutateAsync({ petId, nextFavorited: !isFavorite })
        .catch(() => undefined)
        .finally(() => {
          requestPending.current = false
        })
    },
  }
}

/**
 * 앱이 쌓은 위 화면에서 바뀐 분양글 관심을 이 화면 캐시에 반영한다.
 * 목록·인기·상세 카드는 그 값만 고치고(재조회 없음), 관심 목록은 순서·페이지가 서버 기준이라 다시 받는다.
 */
export const useAdoptionFavoriteStackSync = () => {
  const qc = useQueryClient()
  useEffect(
    () =>
      subscribeStackChanges('adoption-favorite', ({ id, isFavorited, favoriteCount }) => {
        qc.setQueriesData({ queryKey: adoptionQueries.all() }, (data) =>
          patchAdoptionCache(data, id, (pet) => ({ ...pet, isFavorited, favoriteCount })),
        )
        void qc.invalidateQueries({ queryKey: adoptionQueries.myFavoritesAll() })
        void qc.invalidateQueries({ queryKey: adoptionQueries.all(), refetchType: 'none' })
      }),
    [qc],
  )
}

export const useCreateAdoptionApplication = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateAdoptionApplicationRequest) => createAdoptionApplication(data),
    // 신청은 상태/카운트가 여러 곳에 걸쳐 바뀌므로 관심 토글과 달리 전체 무효화가 맞다
    onSuccess: () => qc.invalidateQueries({ queryKey: adoptionQueries.all() }),
  })
}
