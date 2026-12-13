import { ANIMAL_FACE_IMAGE, REGION_GROUPS } from '@/shared/config'
import type { TabBarItem } from '@/shared/ui'
import type { AdoptionSortType, AnimalCategory } from '@/shared/types'

export type ExploreType = 'adoption' | 'breeder' | 'wanted'
export type ExploreStatus = 'all' | 'available' | 'reserved'

export const WANTED_BREED_FILTER_LIMIT = 10

// 목록 섹션 아래 간격 — mo 20px → tab+ 40px. 위는 '총 N명' 줄과의 줄 간격(gap-3)이 맡고, 좌우는 페이지 틀이 정한다.
// (그리드/featured 레이아웃 클래스는 단일 소비자인 ExploreListingSection 로컬 상수로 이동)
export const EXPLORE_SECTION_CONTAINER = 'pb-5 tab:pb-10'

// PC 는 왼쪽 필터 칸만큼 목록이 좁아져 공통 5열 대신 3열(1024) → 4열(1440)로 둔다
export const EXPLORE_GRID = 'lap:grid-cols-3 pc:grid-cols-4'

export const EXPLORE_TABS: ReadonlyArray<TabBarItem & { value: ExploreType }> = [
  { value: 'breeder', label: '브리더 탐색' },
  { value: 'adoption', label: '입양 탐색' },
  { value: 'wanted', label: '분양 희망' },
]

/** 탭마다 개수 단위 — '총 N명의 브리더', 'N개의 분양글 보기' */
export const EXPLORE_COUNT_UNIT: Record<ExploreType, string> = {
  breeder: '명의 브리더',
  adoption: '개의 분양글',
  wanted: '개의 분양 희망 글',
}

// 분양 상태 — 브리더 탐색 API 는 '분양 가능' 하나만 거를 수 있어 예약중이 없다 (브리더는 스위치 하나로 고른다)
export const ADOPTION_STATUS_OPTIONS: ReadonlyArray<{ value: ExploreStatus; label: string }> = [
  { value: 'all', label: '전체' },
  { value: 'available', label: '분양중' },
  { value: 'reserved', label: '예약중' },
]

export const SORT_OPTIONS: ReadonlyArray<{ value: AdoptionSortType; label: string }> = [
  { value: 'popular', label: '인기순' },
  { value: 'latest', label: '최신순' },
]

// 동물 종류 앞 얼굴 그림 — 커뮤니티 동물 목록과 같은 공통 그림, '전체'만 탐색의 발바닥
export const CATEGORY_ICON: Record<AnimalCategory, string> = {
  all: '/images/category/cta-paw.svg',
  ...ANIMAL_FACE_IMAGE,
}

export const ALL_REGIONS = 'all'

export type ExploreRegion = typeof ALL_REGIONS | (typeof REGION_GROUPS)[number]['value']

export const REGION_OPTIONS: ReadonlyArray<{ value: ExploreRegion; label: string }> = [
  { value: ALL_REGIONS, label: '전체 지역' },
  ...REGION_GROUPS,
]
