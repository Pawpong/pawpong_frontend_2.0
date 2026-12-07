import { afterEach } from 'vitest'
// 실제 화면과 같은 CSS 로 띄워야 숨김·폭에 따른 배치까지 확인된다
import '../../src/app/globals.css'

// 테스트가 심은 쿠키(로그인 accessToken·userRole 등)를 매 테스트 뒤 지운다 — 같은 주소라 남으면
// 다음 테스트·파일이 로그인 상태로 돌아 비로그인 화면 확인이 가끔 실패했다(#784).
// 로그인이 필요한 테스트는 스스로 쿠키를 심는다
afterEach(() => {
  for (const row of document.cookie.split('; ')) {
    const name = row.split('=')[0]
    if (name) document.cookie = `${name}=; path=/; max-age=0`
  }
})
