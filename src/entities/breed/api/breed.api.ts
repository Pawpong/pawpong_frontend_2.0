import { apiClient, API_VERSION, unwrap } from '@/shared/api'
import type { ApiResponseFull, BreedList, BreedPetType } from '@/shared/types'

/** 동물별 품종 목록 (로그인 없이 조회) */
export const getBreeds = async (petType: BreedPetType): Promise<BreedList> => {
  const response = await apiClient.get<ApiResponseFull<BreedList>>(
    `${API_VERSION}/breeds/${petType}`,
  )
  return unwrap(response, '품종 목록을 불러오지 못했습니다.')
}
