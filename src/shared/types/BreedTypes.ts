/** 품종 목록이 있는 동물 — 도마뱀은 목록이 없다 (GET /v2/breeds/reptile 은 400) */
export type BreedPetType = 'dog' | 'cat'

/** 품종 묶음 — 강아지는 크기(소형견·중형견·대형견), 고양이는 털 길이(단모·장모) */
export interface BreedCategory {
  category: string
  categoryDescription: string
  breeds: string[]
}

/** 동물별 품종 목록 (GET /v2/breeds/{petType}, 관리자가 관리) */
export interface BreedList {
  petType: BreedPetType
  categories: BreedCategory[]
}
