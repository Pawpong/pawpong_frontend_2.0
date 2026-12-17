export const SITE_URL = 'https://pawpong.kr'
export const SITE_NAME = '포퐁'
export const SITE_DESCRIPTION =
  '포퐁에서 강아지·고양이·파충류와 브리더를 찾아보세요. 입양 전에는 브리더와 건강 상태와 사육 환경을 상담하고, 입양 후에는 커뮤니티에서 일상을 나눌 수 있어요.'
export const SHARE_IMAGE = `${SITE_URL}/images/logo/share-logo.png`

/**
 * 배경색이 있는 화면의 theme-color — 앱은 이 색으로 상태바 자리를 칠한다(NativeViewportBridge → PAGE_COLOR).
 * globals.css 의 같은 이름 색과 맞춘다.
 */
export const PAGE_THEME_COLOR = {
  /** secondary-100 — 로그인 */
  butter: '#fdf0d2',
  /** point-50 — 분양글 작성·수정 */
  cream: '#f8f6f2',
} as const
