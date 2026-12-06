import { isApiError } from '@/shared/api'

// 백엔드가 알려 주는 글 공개 제한 사유는 이것 하나다 (get-community-post-detail.use-case assertViewable).
// 나만보기·임시저장·없는 글은 존재를 숨기려고 모두 '찾을 수 없음'으로 오므로 구분하지 않는다.
const FOLLOWERS_ONLY_POST_ERROR = '팔로워에게만 공개된 게시글입니다.'

/** 글 상세 조회 오류가 '팔로워에게만 공개'인지 — 서버 문구 그대로 맞춘다 */
export const isFollowersOnlyPostError = (error: unknown) =>
  isApiError(error) && error.message === FOLLOWERS_ONLY_POST_ERROR
