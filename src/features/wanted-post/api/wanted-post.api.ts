import { apiClient, API_VERSION, unwrap, unwrapVoid } from '@/shared/api'
import type { ApiResponseFull, WantedPostRequest } from '@/shared/types'

const BASE = `${API_VERSION}/wanted-posts`

export const createWantedPost = async (
  data: WantedPostRequest,
): Promise<{ wantedPostId: string }> => {
  const response = await apiClient.post<ApiResponseFull<{ wantedPostId: string }>>(BASE, data)
  return unwrap(response, '분양 희망 글을 올리지 못했습니다.')
}

export const updateWantedPost = async (id: string, data: WantedPostRequest): Promise<void> => {
  const response = await apiClient.patch<ApiResponseFull<null>>(`${BASE}/${id}`, data)
  return unwrapVoid(response, '분양 희망 글을 수정하지 못했습니다.')
}

/** 입양 완료로 바꾼다 — 되돌릴 수 없고, 새 연락만 막는다 */
export const completeWantedPost = async (id: string): Promise<void> => {
  const response = await apiClient.patch<ApiResponseFull<null>>(`${BASE}/${id}/complete`)
  return unwrapVoid(response, '입양 완료로 바꾸지 못했습니다.')
}

export const deleteWantedPost = async (id: string): Promise<void> => {
  const response = await apiClient.delete<ApiResponseFull<null>>(`${BASE}/${id}`)
  return unwrapVoid(response, '분양 희망 글을 삭제하지 못했습니다.')
}
