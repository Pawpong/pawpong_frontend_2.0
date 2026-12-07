import path from 'node:path'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

// 화면 동작 테스트 — 컴포넌트를 실제 브라우저(앱과 같은 WebKit)에 띄워 누르고 확인한다.
// 규칙·계산은 node:test 단위 테스트(tests/*.test.cjs), 배포 뒤 전체 흐름은 e2e/ 가 맡는다.
const stub = (file: string) => path.resolve('tests/component/stubs', file)

export default defineConfig({
  // Next.js 가 빌드 때 넣어 주는 값. API 주소는 없는 주소라 가짜 응답이 빠진 요청은 바로 실패한다
  define: {
    'process.env': JSON.stringify({ NEXT_PUBLIC_API_BASE_URL: 'https://api.test.invalid' }),
  },
  resolve: {
    alias: [
      // Next.js 가 서버에서 채워 주는 기능만 바꾼다. 화면 코드는 그대로 쓴다
      { find: 'next/navigation', replacement: stub('navigation.ts') },
      { find: 'next/image', replacement: stub('image.tsx') },
      { find: 'next/link', replacement: stub('link.tsx') },
      { find: 'next/font/local', replacement: stub('font.ts') },
      { find: /^@\//, replacement: `${path.resolve('src')}/` },
    ],
  },
  test: {
    include: ['tests/component/**/*.test.tsx'],
    setupFiles: ['tests/component/setup.ts'],
    // 파일을 하나씩 돌린다 — 같은 주소의 로그인 쿠키(accessToken·userRole)를 여러 파일이 쓰고 지워서,
    // 동시에 돌면 다른 파일이 바꾼 쿠키에 '계정이 바뀜'으로 반응해 가끔 실패했다(#784).
    // WebKit 한 개에서 화면을 여러 개 띄우지 않아 전체 실행도 더 빠르다 (로컬 41초 → 26초)
    fileParallelism: false,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'webkit' }],
      viewport: { width: 390, height: 844 },
    },
  },
})
