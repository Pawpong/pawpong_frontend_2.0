'use client'

import { useCallback, useMemo } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { REGION_GROUPS } from '@/shared/config'
import { ANIMAL_CATEGORIES } from '@/shared/types'
import type { AdoptionSortType, AnimalCategory } from '@/shared/types'
import { ALL_REGIONS, EXPLORE_TABS, WANTED_BREED_FILTER_LIMIT } from './constants'
import type { ExploreRegion, ExploreStatus, ExploreType } from './constants'

export interface ExploreQuery {
  type: ExploreType
  category: AnimalCategory
  status: ExploreStatus
  sort: AdoptionSortType
  /** 시·도 묶음. 'all' 이면 지역 미선택 (브리더 탐색·분양 희망) */
  region: ExploreRegion
  /** 고른 품종 (분양 희망만, URL 에는 쉼표로 이어 둔다) */
  breeds: string[]
  keyword: string
}

/** 조건 없이 연 탐색(브리더·인기순) — 홈 브리더 미리보기도 이 조회를 그대로 써 '전체 보기'와 캐시·순서가 같다 */
export const DEFAULT_QUERY: ExploreQuery = {
  type: 'breeder',
  category: 'all',
  status: 'all',
  sort: 'popular',
  region: ALL_REGIONS,
  breeds: [],
  keyword: '',
}

/** 탭마다 거를 수 있는 분양 상태 — 예약중은 입양 탐색에만, 분양 희망에는 없다 */
const STATUSES: Record<ExploreType, ExploreStatus[]> = {
  breeder: ['available'],
  adoption: ['available', 'reserved'],
  wanted: [],
}

const normalizeBreeds = (breeds: string[]) =>
  [...new Set(breeds.map((breed) => breed.trim()).filter(Boolean))].slice(
    0,
    WANTED_BREED_FILTER_LIMIT,
  )

const parseQuery = (params: URLSearchParams): ExploreQuery => {
  const type: ExploreType =
    EXPLORE_TABS.find((tab) => tab.value === params.get('type'))?.value ?? 'breeder'
  const category = params.get('category') as AnimalCategory | null
  const region = REGION_GROUPS.find((group) => group.value === params.get('region'))
  return {
    type,
    category: category && ANIMAL_CATEGORIES.includes(category) ? category : 'all',
    status: STATUSES[type].find((status) => status === params.get('status')) ?? 'all',
    // 분양 희망은 최신순 하나뿐이라 정렬이 없다
    sort: params.get('sort') === 'latest' && type !== 'wanted' ? 'latest' : 'popular',
    region: (type !== 'adoption' && region?.value) || ALL_REGIONS,
    breeds: type === 'wanted' ? normalizeBreeds(params.get('breeds')?.split(',') ?? []) : [],
    keyword: params.get('keyword') ?? '',
  }
}

/** 결과를 실제로 줄이는 조건이 하나라도 걸렸는가 (정렬은 순서만 바꾸므로 제외) */
export const hasNarrowedQuery = (query: ExploreQuery) =>
  query.category !== 'all' ||
  query.status !== 'all' ||
  query.region !== ALL_REGIONS ||
  query.breeds.length > 0 ||
  query.keyword !== ''

/** 필터 버튼의 숫자 — 정렬·분양 상태·지역 중 기본값에서 바꾼 개수 (동물 종류·검색어는 화면에 늘 보여 뺀다) */
export const countExploreFilters = (query: ExploreQuery) =>
  [query.sort !== 'popular', query.status !== 'all', query.region !== ALL_REGIONS].filter(Boolean)
    .length

/**
 * 탐색 조회 조건은 URL 이 단일 출처다 — 뒤로가기·새로고침·공유가 같은 화면을 복원한다.
 * 정적 프리렌더된 이 페이지에서 searchParams 만 바꾸는 router.push/replace 는 프로덕션에서
 * 현재 URL 로 되돌려지므로, Next 가 지원하는 네이티브 history API 를 쓴다 (useSearchParams 가 따라온다).
 * 조건 변경은 push(뒤로가기 = 직전 조건), 초기화만 replace.
 */
export const useExploreQuery = () => {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const query = useMemo(() => parseQuery(searchParams), [searchParams])

  const setQuery = useCallback(
    (patch: Partial<ExploreQuery>, options: { replace?: boolean } = {}) => {
      // 동물을 바꾸면 고른 품종은 지운다 — 다른 동물의 품종이 남지 않게
      const next = { ...query, ...(patch.category && { breeds: [] }), ...patch }
      // utm 같은 다른 파라미터는 남기고, 기본값인 조건은 지워 URL 을 짧게 둔다
      const params = new URLSearchParams(searchParams.toString())
      const entries: Array<[keyof ExploreQuery, string]> = [
        ['type', next.type],
        ['category', next.category],
        ['status', next.status],
        ['sort', next.sort],
        ['region', next.region],
        ['breeds', normalizeBreeds(next.breeds).join(',')],
        ['keyword', next.keyword.trim()],
      ]
      for (const [key, value] of entries) {
        if (!value || value === DEFAULT_QUERY[key]) params.delete(key)
        else params.set(key, value)
      }
      const search = params.toString()
      const href = search ? `${pathname}?${search}` : pathname
      if (options.replace) window.history.replaceState(null, '', href)
      else window.history.pushState(null, '', href)
    },
    [pathname, query, searchParams],
  )

  return { query, setQuery }
}
