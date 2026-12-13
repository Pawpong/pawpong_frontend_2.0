export const SITE_URL = 'https://pawpong.kr'
export const SITE_NAME = '포퐁'
export const SITE_DESCRIPTION =
  '새로운 가족과의 만남, 포퐁. 반려동물을 만나고 브리더와 소통하며 우리 아이의 일상을 나눠보세요.'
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
