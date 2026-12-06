'use client'

import { BeforeAfterSlider } from '@/shared/ui'
import { ActivityBadgeRow, ActivityLevelBadge, toActivityLevel } from '@/entities/gamification'

import type { ReactNode } from 'react'
import type { CommunityPostDetail } from '@/shared/types'
import { hidesLoadedContent, loadErrorView, type LoadErrorKind } from '@/shared/api'
import {
  DeleteConfirmModal,
  ImageCarousel,
  LoadErrorState,
  LoginPromptModal,
  ProfileAvatar,
  type LoadErrorExit,
} from '@/shared/ui'
import { useAuthStatus } from '@/shared/lib/useAuthStatus'
import { withReturnUrl } from '@/shared/lib/normalizeReturnUrl'
import {
  COMMUNITY_CAROUSEL_STYLE,
  COMMUNITY_LOGIN_PROMPT,
  CommunityPostActions,
  PostMoreMenu,
  isFollowersOnlyPostError,
} from '@/entities/community'
import { useLoginGuard } from '@/shared/lib/useLoginGuard'
import { cn } from '@/shared/lib/cn'
import { formatRelativeTime } from '@/shared/lib/formatRelativeTime'
import { SkeletonBlock } from '@/shared/ui/Skeleton'
import { usePostDetail } from '../post/[postId]/_ui/usePostDetail'
import { useCommentThread } from '../post/[postId]/_ui/useCommentThread'
import { CommentList } from '../post/[postId]/_ui/CommentList'
import { CommentComposerBar } from '../post/[postId]/_ui/CommentComposerBar'
import { CommunityExperiencePanel } from './CommunityExperiencePanel'
import { isCommunityPostHeld } from '@/entities/community'
import { CommunityPostReviewPanel } from './CommunityPostReviewPanel'

/**
 * 게시글 상세 본문 (Figma feed-detail, node 3753:246802)
 * pc는 이미지/댓글 좌우 분할(side-by-side), tab 모달과 mo 페이지는 세로 스택(stacked)으로
 * 같은 컴포넌트를 공유한다 — Figma에서 tab과 mo가 device=tab-mo 하나를 쓰는 것과 동일하다.
 */
interface PostDetailPanelProps {
  postId: string
  publicPost?: CommunityPostDetail
  /** page: 직접 진입 페이지 · side-by-side/stacked: 모달 */
  layout: 'side-by-side' | 'stacked' | 'page'
  /** 헤더 오른쪽 끝 아이콘 — 모달은 닫기(X), mo 페이지는 목록으로 */
  trailingAction?: ReactNode
  /** 모달 닫기 — 볼 수 없는 글 안내에서 목록으로 가는 대신 이 동작으로 닫는다(커뮤니티는 뒤로, 홈은 홈 위에서) */
  onClose?: () => void
  className?: string
}

// 글 상세 API 는 없는 글·나만보기·임시저장·팔로워 전용을 모두 400 으로 준다 (존재를 숨기려고 구분하지 않음)
const POST_GONE: readonly LoadErrorKind[] = ['badRequest', 'notFound']

// 두 레이아웃 분기에 같은 값이 있어 상수로
const COMPOSER_CLASS =
  'shrink-0 border-t border-neutral-150 bg-base-white px-4 pb-[env(safe-area-inset-bottom)]'

const PostDetailPanel = ({
  postId,
  publicPost,
  layout,
  trailingAction,
  onClose,
  className,
}: PostDetailPanelProps) => {
  const isPage = layout === 'page'
  const {
    router,
    post,
    isPending,
    isError,
    error,
    refetch,
    isOwner,
    toggleLike,
    isLikePending,
    toggleBookmark,
    isBookmarkPending,
    confirmDeletePost,
    setConfirmDeletePost,
    handleDeletePost,
    isDeletePending,
    isFetching: isRetrying,
  } = usePostDetail(postId, publicPost)
  // 좋아요·북마크는 비로그인 요청이 401로 떨어지므로 먼저 로그인으로 유도한다
  const { guard, isPromptOpen, setPromptOpen } = useLoginGuard()
  // 목록과 입력창이 서로 떨어진 자리에 배치되므로 스레드 상태는 여기서 한 번만 만든다
  const { isLoggedIn } = useAuthStatus()
  // 최신 응답으로 판단한다 — 없어졌거나 공개가 제한되면 캐시에 글이 남아 있어도 본문·댓글·반응을 모두 내린다
  const view = isError ? loadErrorView(error, POST_GONE) : null
  const gone = hidesLoadedContent(view)
  const held = !!post && isCommunityPostHeld(post)
  const interactive = !!post && !gone && post.status === 'published' && !held
  const thread = useCommentThread(postId, interactive)

  // 캐시가 없는 직접 진입에서는 상세 응답 전까지 채울 값이 없다 — 빈 패널 대신 상태를 알린다
  if (!post && isPending && !isError) {
    // 실제 글과 같은 배치(좌우 모달은 사진 60%·글 40%, 세로는 정사각 사진 아래 글)로 자리를 잡는다.
    const sideBySide = layout === 'side-by-side'
    const lines = (
      <div className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <SkeletonBlock className="size-8 rounded-full" />
          <SkeletonBlock className="h-4 w-24 rounded" />
        </div>
        <SkeletonBlock className="h-4 w-3/4 rounded" />
        <SkeletonBlock className="h-4 w-1/2 rounded" />
      </div>
    )
    return (
      <div
        role="status"
        aria-busy="true"
        className={cn(
          isPage ? 'flex w-full' : 'flex h-full min-h-0 w-full',
          sideBySide ? 'flex-row' : 'flex-col',
          className,
        )}
      >
        <span className="sr-only">게시글을 불러오는 중이에요.</span>
        {sideBySide ? (
          <>
            <SkeletonBlock className="h-full w-[60%] shrink-0 rounded-none" />
            <div className="flex w-[40%] flex-col">
              {trailingAction && (
                <div className="flex shrink-0 items-center justify-end px-4 py-2">
                  {trailingAction}
                </div>
              )}
              {lines}
            </div>
          </>
        ) : (
          <>
            <div className="flex shrink-0 items-center justify-end px-4 py-2">{trailingAction}</div>
            <SkeletonBlock className="aspect-square w-full shrink-0 rounded-none" />
            {lines}
          </>
        )}
      </div>
    )
  }

  const postUrl = `/community/post/${postId}`
  const errorProps = {
    view: view ?? ('gone' as const),
    failedMessage: '게시글을 불러오지 못했어요.',
    onRetry: () => void refetch(),
    isRetrying,
    // 홈에서 연 팝업은 주소창이 홈이라 지금 주소 대신 글 상세 주소로 돌아온다
    returnUrl: postUrl,
  }

  if (!post || gone) {
    const followersOnly = isFollowersOnlyPostError(error)
    const exit: LoadErrorExit | undefined =
      followersOnly && !isLoggedIn
        ? { label: '로그인하기', href: withReturnUrl('/login', postUrl) }
        : isPage
          ? { label: '커뮤니티로 가기', href: '/community' }
          : onClose && { label: '닫기', onClick: onClose }
    return (
      <div
        className={cn(
          isPage ? 'flex min-h-64 w-full flex-col' : 'flex h-full min-h-0 w-full flex-col',
          className,
        )}
      >
        <div className="flex shrink-0 items-center justify-end px-4 py-2">{trailingAction}</div>
        <LoadErrorState
          {...errorProps}
          goneMessage={
            followersOnly
              ? '팔로워에게만 공개된 게시글이에요.'
              : '삭제되었거나 볼 수 없는 게시글이에요.'
          }
          exit={exit}
          className="min-h-0 flex-1"
        />
      </div>
    )
  }

  // 일시 실패(5xx·네트워크·429)는 보이던 글을 그대로 두고 위에 작게 알린다
  const staleNotice = view && (
    <LoadErrorState
      {...errorProps}
      goneMessage=""
      layout="inline"
      className={
        isPage
          ? 'mb-4 flex flex-wrap items-center gap-3'
          : 'flex flex-wrap items-center gap-3 px-4 py-2'
      }
    />
  )

  const hasImages = post.photoUrls.length > 0
  const isSideBySide = layout === 'side-by-side'

  // 저장·공유는 반응을 열 수 있는 글에만, 수정·삭제는 내 글에만 둔다
  const moreMenu = (
    <PostMoreMenu
      saved={post.isSaved}
      onToggleSave={interactive && !isBookmarkPending ? guard(toggleBookmark) : undefined}
      share={
        interactive && post.visibility === 'public'
          ? {
              url: `/community/post/${postId}`,
              title: post.title || `${post.authorNickname}님의 게시글`,
              description: post.body,
              imageUrl: post.photoUrls[0],
            }
          : undefined
      }
      onEdit={isOwner ? () => router.push(`/community/post/${postId}/edit`) : undefined}
      onDelete={isOwner ? () => setConfirmDeletePost(true) : undefined}
    />
  )

  const header = (
    <div
      className={cn(
        'flex shrink-0 items-center justify-between gap-2',
        isPage ? 'py-4' : 'px-4 py-2',
      )}
    >
      {/* 전체 페이지 이동으로 홈에서 연 모달과 인터셉트 모달 상태도 함께 정리한다. */}
      <a
        href={`/home/${post.authorId}`}
        aria-label={`${post.authorNickname}님의 홈으로 이동`}
        className="flex min-w-0 items-center gap-2 rounded-lg focus-ring"
      >
        <ProfileAvatar
          size="medium"
          src={post.authorProfileImageUrl}
          alt={post.authorNickname}
          className="shrink-0"
        />
        <span className="min-w-0">
          {/* 다른 화면과 같이 레벨 그림을 이름 앞에 둔다. 긴 이름은 이름만 줄인다 */}
          <span className="flex min-w-0 items-center gap-1">
            {/* 작성자 레벨·대표 배지는 상세 응답에 함께 실려 와 글과 같이 뜬다 */}
            <ActivityLevelBadge level={toActivityLevel(post.authorActivity?.level)} />
            <span className="min-w-0 truncate text-body-lg font-semibold text-neutral-850">
              {post.authorNickname}
            </span>
            {/* 상대 시각은 서버와 브라우저 시계가 달라 글자가 어긋날 수 있다 */}
            <time
              dateTime={post.createdAt}
              suppressHydrationWarning
              className="shrink-0 text-body-sm text-neutral-700"
            >
              · {formatRelativeTime(post.createdAt)}
            </time>
          </span>
          <ActivityBadgeRow badges={post.authorActivity?.badges ?? []} />
        </span>
      </a>
      {trailingAction ?? (isPage && moreMenu)}
    </div>
  )

  const caption = (
    <div
      className={cn(
        'flex shrink-0 justify-between',
        isPage ? 'items-start gap-3 pt-4' : 'items-center gap-2 px-4 py-3',
      )}
    >
      <p
        className={cn(
          'min-w-0 flex-1 font-medium break-words whitespace-pre-wrap text-neutral-850',
          isPage ? 'text-body-lg leading-relaxed' : 'text-body-md leading-relaxed',
        )}
      >
        {post.body}
      </p>
      {!isPage && moreMenu}
    </div>
  )

  // 인스타그램처럼 액션바는 본문 흐름 안에 두고, 하단에는 입력창만 고정한다
  const actionBar = interactive && (
    <div className={isPage ? 'py-2' : 'border-b border-neutral-100 px-4 py-3'}>
      <CommunityPostActions
        likeCount={post.likeCount}
        commentCount={post.commentCount}
        liked={post.isLiked}
        onToggleLike={isLikePending ? undefined : guard(toggleLike)}
      />
    </div>
  )

  const modals = (
    <>
      <DeleteConfirmModal
        open={confirmDeletePost}
        onOpenChange={setConfirmDeletePost}
        target="게시글"
        onConfirm={handleDeletePost}
        isPending={isDeletePending}
      />
      <LoginPromptModal
        open={isPromptOpen}
        onOpenChange={setPromptOpen}
        description={COMMUNITY_LOGIN_PROMPT.reaction}
      />
    </>
  )

  // 브랜드 옐로우 점·불투명 진회색 화살표 — 피드 카드와 동일한 톤
  const comparison = post.aiComparison
  const extraImages = comparison
    ? post.photoUrls.filter(
        (_, index) => index !== comparison.beforePhotoIndex && index !== comparison.afterPhotoIndex,
      )
    : []
  const imageCarousel =
    hasImages &&
    (comparison &&
    post.photoUrls[comparison.beforePhotoIndex] &&
    post.photoUrls[comparison.afterPhotoIndex] ? (
      <div className={isSideBySide ? 'h-full w-[60%] shrink-0 overflow-y-auto' : 'w-full shrink-0'}>
        <BeforeAfterSlider
          beforeSrc={post.photoUrls[comparison.beforePhotoIndex]}
          afterSrc={post.photoUrls[comparison.afterPhotoIndex]}
          className={isPage ? 'rounded-xl' : 'rounded-none'}
        />
        {extraImages.length > 0 && (
          <ImageCarousel
            images={extraImages}
            alt={post.authorNickname}
            bgClassName="bg-white"
            imageClassName="object-contain"
            className="aspect-square w-full"
            {...COMMUNITY_CAROUSEL_STYLE}
          />
        )}
      </div>
    ) : (
      <ImageCarousel
        images={post.photoUrls}
        alt={post.authorNickname}
        preloadFirstImage
        bgClassName={isPage ? 'bg-neutral-50' : 'bg-white'}
        imageClassName="object-contain"
        className={
          isSideBySide
            ? 'h-full w-[60%] shrink-0'
            : isPage
              ? 'aspect-[4/3] w-full overflow-hidden rounded-xl'
              : 'aspect-square w-full shrink-0'
        }
        {...COMMUNITY_CAROUSEL_STYLE}
      />
    ))

  if (isPage) {
    return (
      <article className={cn('w-full', className)}>
        {staleNotice}
        <header className="mb-2 lap:max-w-[calc(100%-20rem)]">
          {/* 제목 없는 글은 대신 문구를 보이지 않고 화면 읽기 프로그램용 제목만 둔다 */}
          <h1
            className={cn(
              'font-cafe24 text-2xl leading-[1.4] break-words text-neutral-850 tab:text-[1.75rem] pc:text-[2rem]',
              !post.title && 'sr-only',
            )}
          >
            {post.title || '커뮤니티 이야기'}
          </h1>
          {header}
        </header>
        <div className="grid min-w-0 gap-8 lap:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="min-w-0">
            {imageCarousel}
            {caption}
            <CommunityPostReviewPanel post={post} isOwner={isOwner} />
            {actionBar}
          </div>
          <aside className="min-w-0" aria-label="게시글의 주제와 관련 이야기">
            <CommunityExperiencePanel post={post} isOwner={isOwner} presentation="page" />
          </aside>
        </div>
        {interactive && (
          <section
            aria-labelledby="post-comments-title"
            className="mt-6 border-t border-neutral-150 pt-6 lap:mr-[20rem]"
          >
            <h2 id="post-comments-title" className="mb-1 font-cafe24 text-lg text-neutral-850">
              댓글 <span className="text-neutral-700">{post.commentCount}</span>
            </h2>
            <CommentComposerBar thread={thread} className="mb-2" />
            <CommentList thread={thread} />
          </section>
        )}
        {modals}
      </article>
    )
  }

  if (isSideBySide) {
    return (
      <div className={cn('flex h-full min-h-0 w-full flex-row', className)}>
        {imageCarousel}
        <div
          className={cn(
            'flex min-h-0 flex-col',
            hasImages ? 'w-[40%] border-l border-neutral-100' : 'flex-1',
          )}
        >
          {staleNotice}
          {header}
          <div className="min-h-0 flex-1 overflow-y-auto">
            {caption}
            <CommunityPostReviewPanel post={post} isOwner={isOwner} />
            <CommunityExperiencePanel post={post} isOwner={isOwner} />
            {actionBar}
            {interactive && (
              <div className="p-4">
                <CommentList thread={thread} />
              </div>
            )}
          </div>
          {interactive && <CommentComposerBar thread={thread} className={COMPOSER_CLASS} />}
        </div>
        {modals}
      </div>
    )
  }

  // stacked — 헤더·액션바만 고정하고 이미지~댓글을 하나의 스크롤 영역으로 묶는다
  return (
    <div className={cn('flex h-full min-h-0 w-full flex-col', className)}>
      {staleNotice}
      {header}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {imageCarousel}
        {caption}
        <CommunityPostReviewPanel post={post} isOwner={isOwner} />
        <CommunityExperiencePanel post={post} isOwner={isOwner} />
        {actionBar}
        {interactive && (
          <div className="p-4">
            <CommentList thread={thread} />
          </div>
        )}
      </div>
      {interactive && <CommentComposerBar thread={thread} className={COMPOSER_CLASS} />}
      {modals}
    </div>
  )
}

export { PostDetailPanel }
