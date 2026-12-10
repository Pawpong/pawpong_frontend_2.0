import { apiClient, API_VERSION, unwrap } from '@/shared/api'
import type {
  ApiResponseFull,
  PaginationResponse,
  WantedPost,
  WantedPostListParams,
} from '@/shared/types'

/** 열려 있는 분양 희망 글 목록 (로그인 없이 조회) */
export const getWantedPosts = async (
  { petType, regionGroup, keyword, breeds }: WantedPostListParams,
  page: number,
): Promise<PaginationResponse<WantedPost>> => {
  const query = new URLSearchParams({ page: String(page) })
  if (petType) query.set('petType', petType)
  if (regionGroup) query.set('regionGroup', regionGroup)
  if (keyword) query.set('keyword', keyword)
  if (breeds?.length) query.set('breeds', breeds.join(','))

  const response = await apiClient.get<ApiResponseFull<PaginationResponse<WantedPost>>>(
    `${API_VERSION}/wanted-posts?${query.toString()}`,
  )
  return unwrap(response, '분양 희망 글을 불러오지 못했습니다.')
}

/** 내 분양 희망 글 목록 (입양자) */
export const getMyWantedPosts = async (page: number): Promise<PaginationResponse<WantedPost>> => {
  const response = await apiClient.get<ApiResponseFull<PaginationResponse<WantedPost>>>(
    `${API_VERSION}/wanted-posts/me?page=${page}`,
  )
  return unwrap(response, '내 분양 희망 글을 불러오지 못했습니다.')
}

/** 분양 희망 글 상세 (로그인 없이 조회) */
export const getWantedPost = async (wantedPostId: string): Promise<WantedPost> => {
  const response = await apiClient.get<ApiResponseFull<WantedPost>>(
    `${API_VERSION}/wanted-posts/${wantedPostId}`,
  )
  return unwrap(response, '분양 희망 글을 불러오지 못했습니다.')
}
