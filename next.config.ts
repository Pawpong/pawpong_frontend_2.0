import type { NextConfig } from 'next'
import { withSentryConfig } from '@sentry/nextjs/config'

const nextConfig: NextConfig = {
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false,
  },
  // 병렬 모바일 검증 서버가 기존 개발 서버의 빌드 잠금을 공유하지 않게 한다.
  distDir: process.env.PAWPONG_NEXT_DIST_DIR || '.next',
  // Android 에뮬레이터가 호스트 Mac의 로컬 개발 서버에 접근하는 주소.
  allowedDevOrigins: ['10.0.2.2'],
  env: {
    NEXT_PUBLIC_APP_ENV: process.env.VERCEL_ENV || process.env.NEXT_PUBLIC_APP_ENV || 'development',
  },
  // 과거에 발송된 푸시·공유 링크와 구버전 앱의 신청 주소도 유지한다.
  async redirects() {
    return [
      { source: '/applications', destination: '/activity', permanent: false },
      {
        source: '/applications/:path*',
        destination: '/activity/applications/:path*',
        permanent: false,
      },
      // 분양글·게시글 임시저장 목록을 /drafts 한 화면으로 합쳤다
      { source: '/adoption/drafts', destination: '/drafts', permanent: false },
      { source: '/community/drafts', destination: '/drafts', permanent: false },
      // 예전 마이홈·인증 서류 주소 — 앱 안 링크는 없지만 옛 북마크·외부 링크가 남아 있다
      { source: '/my', destination: '/home', permanent: false },
      { source: '/verify', destination: '/profile/verification', permanent: false },
    ]
  },
  // 앱 딥링크 검증 파일.
  // apple-app-site-association 은 확장자가 없어 기본적으로 JSON 으로 서빙되지 않는데,
  // Apple 은 application/json 이 아니면 Universal Links 검증을 실패 처리한다.
  async headers() {
    return [
      {
        source: '/.well-known/apple-app-site-association',
        headers: [{ key: 'Content-Type', value: 'application/json' }],
      },
      {
        source: '/.well-known/assetlinks.json',
        headers: [{ key: 'Content-Type', value: 'application/json' }],
      },
      // public 이미지는 기본이 max-age=0, must-revalidate 라 화면이 다시 붙을 때마다 서버 확인을
      // 기다리느라 비었다가 나타났다(탐색 필터 아이콘·레벨 배지·상태 라벨 등). /_next/image 도 원본의
      // max-age 를 따른다. 파일은 v1·v2 처럼 새 이름으로 바꿔 넣으므로 하루 캐시 + 일주일 뒤 갱신으로 둔다.
      ...['/images/:path*', '/gamification/:path*', '/playground/:path*'].map((source) => ({
        source,
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
        ],
      })),
    ]
  },
  images: {
    // 쿠키로 권한을 확인하는 API 이미지는 공유 최적화 캐시에 저장하지 않는다.
    localPatterns: [
      { pathname: '/images/**' },
      { pathname: '/playground/**' },
      { pathname: '/gamification/**' },
      { pathname: '/_next/static/media/**' },
      { pathname: '/*.svg' },
    ],
    // 글자를 이미지에 그려 넣은 예전 홈 배너만 100, 나머지는 기본 75 를 쓴다.
    qualities: [75, 100],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'kr.object.iwinv.kr',
      },
      // 로컬/개발 시드 데이터의 placeholder 이미지 (community 시드 게시글 등)
      {
        protocol: 'https',
        hostname: 'picsum.photos',
      },
    ],
  },
}

export default withSentryConfig(nextConfig, {
  org: 'pawpong-mq',
  project: 'pawpong-web-production',
  silent: !process.env.CI,
  widenClientFileUpload: true,
})
