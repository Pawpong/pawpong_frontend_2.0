import { cn } from '@/shared/lib/cn'

/**
 * 페이지 틀(폭·좌우 여백·위아래 여백) — 라우트 레이아웃 (page)·(narrow)·(composer) 와 회원가입 레이아웃만 쓴다.
 * narrow 는 약관·계정처럼 한 줄로 읽는 화면의 좁은 폭, composer 는 글쓰기 화면 폭.
 * 값은 globals.css 의 page-frame 한 곳에서 정한다.
 */
const PageFrame = ({
  narrow = false,
  composer = false,
  children,
}: {
  narrow?: boolean
  composer?: boolean
  children: React.ReactNode
}) => (
  <div
    className={cn(
      'page-frame',
      narrow && '[--frame-max-width:var(--page-narrow-width)]',
      composer && '[--frame-max-width:var(--page-composer-width)]',
    )}
  >
    {children}
  </div>
)

export { PageFrame }
