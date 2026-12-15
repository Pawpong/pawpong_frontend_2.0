/**
 * 포퐁 앱(RN 웹뷰)이 UA 에 붙이는 표시 → <html> data 속성. 이 목록 한 곳에서만 정한다.
 * 루트 레이아웃의 첫 페인트 스크립트와 AppFlagBridge(하이드레이션 복구)가 같은 목록을 쓴다.
 * - PawpongApp/   → data-app          (앱 전용 숨김·모양: in-data-app:)
 * - PawpongTabs/  → data-native-tabs  (앱이 하단 탭 바를 그림: in-data-native-tabs:, hasNativeTabBar)
 * - PawpongStack/ → data-native-stack (상세를 새 화면으로 쌓음: hasNativeStack)
 */
export const APP_UA_FLAGS = [
  ['PawpongApp/', 'app'],
  ['PawpongTabs/', 'nativeTabs'],
  ['PawpongStack/', 'nativeStack'],
] as const

export const APP_VIEWPORT =
  'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover'

// Next가 head 앞에 넣은 viewport를 첫 페인트 전에 맞춘다. iOS 앱 밖에서는 확대 설정을 바꾸지 않는다.
const IOS_VIEWPORT_SCRIPT = `if(u.indexOf('PawpongApp/iOS')>-1)document.querySelectorAll('meta[name="viewport"]').forEach(function(m){m.content='${APP_VIEWPORT}'});`

export const APP_FLAGS_SCRIPT = `var u=navigator.userAgent,d=document.documentElement.dataset;${APP_UA_FLAGS.map(
  ([marker, key]) => `if(u.indexOf('${marker}')>-1)d.${key}='';`,
).join('')}${IOS_VIEWPORT_SCRIPT}`
