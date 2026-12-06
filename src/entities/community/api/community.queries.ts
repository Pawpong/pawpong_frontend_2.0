import {
  createInfiniteQuery,
  createQuery,
  STALE_TIME,
  getAuthReadSession,
  isApiError,
  toUnavailable,
  type AuthReadSession,
  type Unavailable,
} from '@/shared/api'
import type { CommunitySortType, CommunityPetType, CommunityDiscoveryFilters } from '@/shared/types'
import {
  getCommunityPosts,
  getCommunityPostDetail,
  getRelatedCommunityPosts,
  getCommunityComments,
  getMyBookmarkedPosts,
  getMyCommentedPosts,
  getMyDraftPosts,
  getMyLikedPosts,
  getCurrentCommunityHallOfFame,
  getCommunityHallOfFameHistory,
} from './community.api'

// 글 상세 API 는 없는 글·나만보기·임시저장·팔로워 전용을 모두 400 으로 준다 (존재를 숨기려고 구분하지 않음)
const POST_GONE = ['badRequest', 'notFound'] as const
// 그중 서버가 알려 주는 공개 제한 사유는 이것 하나다 (get-community-post-detail.use-case assertViewable)
const FOLLOWERS_ONLY_POST_ERROR = '팔로워에게만 공개된 게시글입니다.'

export const communityQueries = {
  all: () => ['community'] as const,

  postsAll: () => [...communityQueries.all(), 'posts'] as const,

  posts: (
    sort: CommunitySortType = 'latest',
    petType?: CommunityPetType,
    category?: string,
    search?: string,
    pageSize = 15,
    topic?: string,
    discovery?: CommunityDiscoveryFilters,
  ) =>
    createInfiniteQuery({
      queryKey: [
        ...communityQueries.postsAll(),
        sort,
        petType,
        category,
        search,
        pageSize,
        ...(topic ? [topic] : []),
        ...(discovery ? [discovery] : []),
      ],
      queryFn: (page) =>
        getCommunityPosts({
          sort,
          petType,
          category,
          search,
          page,
          pageSize,
          ...(topic ? { topic } : {}),
          ...(discovery ?? {}),
        }),
      staleTime: STALE_TIME.DEFAULT,
    }),

  detailsAll: () => [...communityQueries.all(), 'detail'] as const,

  detailKey: (postId: string) => [...communityQueries.detailsAll(), postId] as const,

  detail: (postId: string) =>
    createQuery({
      queryKey: communityQueries.detailKey(postId),
      queryFn: () =>
        getCommunityPostDetail(postId).catch((error: unknown): Unavailable => ({
          ...toUnavailable(POST_GONE)(error),
          followersOnly: isApiError(error) && error.message === FOLLOWERS_ONLY_POST_ERROR,
        })),
      enabled: !!postId,
      staleTime: STALE_TIME.DEFAULT,
    }),

  // 상세 캐시를 통째로 고치는 낙관적 갱신에 섞이지 않게 별도 키를 쓴다.
  related: (postId: string, enabled = true, pageSize = 6) => ({
    queryKey: [...communityQueries.all(), 'related', postId, pageSize] as const,
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getRelatedCommunityPosts(postId, pageSize, signal),
    enabled: enabled && !!postId,
    retry: false,
    // 곁들이는 영역이라 실패해도 글 화면을 오류 경계로 넘기지 않는다.
    throwOnError: false,
    staleTime: 60_000,
  }),

  myPostsAll: () => [...communityQueries.all(), 'myPosts'] as const,

  // 마이홈 '게시글' 탭 — 내가 쓴 커뮤니티 글(authorId=me). 인증 필요.
  myPosts: (enabled = true, pageSize = 30) =>
    createQuery({
      queryKey: [...communityQueries.myPostsAll(), pageSize],
      queryFn: () => getCommunityPosts({ authorId: 'me', pageSize }),
      enabled,
      staleTime: STALE_TIME.DEFAULT,
    }),

  userPostsAll: () => [...communityQueries.all(), 'userPosts'] as const,

  // 특정 사용자가 쓴 글 — 브리더홈 '게시글' 탭. 글 수 제한이 없어 무한 스크롤로 받는다.
  userPosts: (userId: string, pageSize = 30) =>
    createInfiniteQuery({
      queryKey: [...communityQueries.userPostsAll(), userId, pageSize],
      queryFn: (page) => getCommunityPosts({ authorId: userId, page, pageSize }),
      enabled: !!userId,
      staleTime: STALE_TIME.DEFAULT,
    }),

  draftsAll: () => [...communityQueries.all(), 'drafts'] as const,

  // 임시저장(draft) 한 내 글 — 본인만 조회 가능. 인증 필요.
  drafts: (enabled = true, pageSize = 30) =>
    createQuery({
      queryKey: [...communityQueries.draftsAll(), pageSize],
      queryFn: () => getMyDraftPosts({ pageSize }),
      enabled,
      staleTime: STALE_TIME.DEFAULT,
    }),

  commentsAll: () => [...communityQueries.all(), 'comments'] as const,

  commentsForPost: (postId: string) => [...communityQueries.commentsAll(), postId] as const,

  comments: (
    postId: string,
    pageSize = 20,
    session: AuthReadSession | null = getAuthReadSession(),
  ) =>
    createInfiniteQuery({
      queryKey: [...communityQueries.commentsForPost(postId), pageSize, session?.scope ?? 'guest'],
      queryFn: (page, signal) => getCommunityComments(postId, { page, pageSize }, signal, session),
      enabled: !!postId,
      staleTime: STALE_TIME.DEFAULT,
    }),

  myBookmarksAll: () => [...communityQueries.all(), 'myBookmarks'] as const,

  myBookmarks: (pageSize = 15) =>
    createInfiniteQuery({
      queryKey: [...communityQueries.myBookmarksAll(), pageSize],
      queryFn: (page) => getMyBookmarkedPosts({ page, pageSize }),
      staleTime: STALE_TIME.DEFAULT,
    }),

  // 마이홈 '내가 쓴 글' 탭의 '좋아요한 글' · '댓글 단 글' 칩. 사진 그리드 3·4열에 맞춰 24개씩
  myLikedAll: () => [...communityQueries.all(), 'myLiked'] as const,

  myLiked: (
    pageSize = 24,
    enabled = true,
    session: AuthReadSession | null = getAuthReadSession(),
  ) =>
    createInfiniteQuery({
      queryKey: [...communityQueries.myLikedAll(), session?.scope ?? 'guest', pageSize],
      queryFn: (page, signal) => getMyLikedPosts({ page, pageSize }, session, signal),
      enabled: enabled && Boolean(session),
      staleTime: STALE_TIME.DEFAULT,
    }),

  myCommentedAll: () => [...communityQueries.all(), 'myCommented'] as const,

  myCommented: (
    pageSize = 24,
    enabled = true,
    session: AuthReadSession | null = getAuthReadSession(),
  ) =>
    createInfiniteQuery({
      queryKey: [...communityQueries.myCommentedAll(), session?.scope ?? 'guest', pageSize],
      queryFn: (page, signal) => getMyCommentedPosts({ page, pageSize }, session, signal),
      enabled: enabled && Boolean(session),
      staleTime: STALE_TIME.DEFAULT,
    }),

  hallOfFameAll: () => [...communityQueries.all(), 'hallOfFame'] as const,

  // 서버가 매시 정각에 재집계하므로 짧게 잡을 이유가 없다.
  hallOfFameCurrent: () =>
    createQuery({
      queryKey: [...communityQueries.hallOfFameAll(), 'current'],
      queryFn: () => getCurrentCommunityHallOfFame(),
      staleTime: STALE_TIME.LONG,
    }),

  hallOfFameHistory: (pageSize = 10) =>
    createInfiniteQuery({
      queryKey: [...communityQueries.hallOfFameAll(), 'history', pageSize],
      queryFn: (page) => getCommunityHallOfFameHistory({ page, pageSize }),
      staleTime: STALE_TIME.LONG,
    }),
}
