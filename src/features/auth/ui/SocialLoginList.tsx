'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { AppleIcon, GoogleIcon, KakaoIcon, NaverIcon } from '@/shared/assets'
import { normalizeReturnUrl } from '@/shared/lib/normalizeReturnUrl'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'
import { restoreAuthSession } from '@/shared/lib/authSessionRecovery'
import {
  SOCIAL_PROVIDER_LABEL,
  socialLoginUrl,
  type SocialProvider,
} from '@/shared/lib/socialLogin'

/**
 * 소셜 로그인 버튼 목록 (카카오 / 네이버 / 구글 / Apple)
 *
 * 동작:
 * 1. 버튼 클릭 → 브라우저를 백엔드 OAuth 진입점으로 이동
 *      window.location.href = `${API_BASE}/api/auth/{provider}?returnUrl=...`
 * 2. 백엔드가 소셜 인증 처리 후 프론트로 리다이렉트:
 *      - 기존 회원 → /login/success?accessToken=...&refreshToken=...&returnUrl=...
 *      - 신규 회원 → /signup?tempId=...&provider=...&email=...&name=...&profileImage=...
 *
 * 주의: OAuth 콜백 URL(GOOGLE/KAKAO/NAVER_CALLBACK_URL)이 백엔드 .env 에서
 *       localhost:8080 로 등록돼 있어야 로컬에서 소셜 로그인이 끝까지 완료된다.
 *       (제공사 콘솔에도 동일 콜백이 등록돼 있어야 함)
 *
 * Figma: PC 3414:750712 / Tablet 3414:751419 / Mobile 3414:751420.
 * Figma에 없는 네이버는 같은 FillButton 규격에 공식 브랜드 색을 적용한다.
 */
const SOCIAL_BUTTONS: { provider: SocialProvider; Icon: typeof KakaoIcon }[] = [
  // Figma FillButton(2609:258347)의 브랜드 배경.
  { provider: 'kakao', Icon: KakaoIcon },
  { provider: 'naver', Icon: NaverIcon },
  // Figma FillButton(2609:258329)의 neutral 표면. 구글의 밝은 버튼 규격 안에서 유지한다.
  { provider: 'google', Icon: GoogleIcon },
  // App Store 심사 4.8 — 제3자 소셜 로그인만 제공하면 Apple 로그인도 함께 제공해야 한다.
  // "동등하게 눈에 띄게" 요구하므로 다른 셋과 같은 크기·같은 목록 안에 둔다.
  // 색상은 Apple 가이드라인의 검정 버튼 규격.
  { provider: 'apple', Icon: AppleIcon },
]

interface SocialLoginListProps {
  /** 마지막으로 로그인한 제공자 (서버가 pawpong_last_provider 쿠키에서 읽어 넘긴다) — 그 버튼에 '최근 사용' 배지 */
  lastProvider?: SocialProvider
}

export const SocialLoginList = ({ lastProvider }: SocialLoginListProps) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const returnUrl = normalizeReturnUrl(searchParams.get('returnUrl'))
  const [restoring, setRestoring] = useState(true)

  // 서버 가드(requireAuth)와 같은 기준으로 판정한다.
  // 이름만 보고 판정하면 max-age=0 삭제가 빈 값(`accessToken=`)으로 남았을 때 "로그인됨"이 되고,
  // 서버는 빈 값을 비로그인으로 봐서 /login 으로 되돌린다 → 서로 떠넘기는 무한 리다이렉트가 된다.
  // (실제로 로그아웃 직후 replaceState 100회 제한에 걸려 페이지가 죽었다)
  const readCookie = (name: string) => {
    const prefix = `${name}=`
    const found = document.cookie.split('; ').find((row) => row.startsWith(prefix))
    return found ? decodeURIComponent(found.slice(prefix.length)) : ''
  }

  const isLoggedIn = () => {
    const role = readCookie('userRole')
    return Boolean(readCookie('accessToken')) && (role === 'adopter' || role === 'breeder')
  }

  // 탈퇴 계정 복구 안내로 들어온 경우엔 자동 이탈시키지 않는다.
  // 지난 세션의 accessToken 쿠키가 남아 있으면 복구 확인 모달을 보기도 전에 튕겨 나가고,
  // 그 사이 유효시간 10분짜리 reactivationToken 이 URL 과 함께 유실된다.
  const isReactivationPrompt = searchParams.get('type') === 'deleted_account'

  // 이미 로그인된 상태로 /login 에 진입하면(뒤로가기 등) 즉시 벗어난다 — 로그인 페이지 트랩 방지.
  // replace 로 이동해 /login 이 히스토리에 남지 않게 한다.
  useEffect(() => {
    let cancelled = false
    const restore = async () => {
      // accessToken 쿠키가 만료되어 서버 가드가 보냈어도 유효한 refresh 세션은 복구한다.
      if (!isReactivationPrompt) await restoreAuthSession().catch(() => {})
      if (cancelled) return
      if (!isReactivationPrompt && isLoggedIn()) router.replace(returnUrl)
      setRestoring(false)
    }
    void restore()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, returnUrl, isReactivationPrompt])

  // 버튼 클릭 시점에도 한 번 더 확인 (마운트 이후 다른 탭에서 로그인된 경우 등)
  const redirectIfLoggedIn = (): boolean => {
    if (!isReactivationPrompt && isLoggedIn()) {
      router.replace(returnUrl)
      return true
    }
    return false
  }

  const startSocialLogin = (provider: SocialProvider) => {
    if (redirectIfLoggedIn()) return
    // href 할당 대신 assign() 사용 (react-hooks/immutability 규칙 회피, 동작 동일)
    window.location.assign(socialLoginUrl(provider, returnUrl))
  }

  return (
    <div className="flex w-full flex-col gap-3">
      {SOCIAL_BUTTONS.map(({ provider, Icon }) => (
        <div key={provider} className="relative">
          <Button
            size="lg"
            intent={provider}
            width="full"
            disabled={restoring}
            onClick={() => startSocialLogin(provider)}
          >
            <Icon className="size-5" />
            {`${SOCIAL_PROVIDER_LABEL[provider]}로 계속하기`}
            {provider === lastProvider && <span className="sr-only">(최근 사용)</span>}
          </Button>
          {/* 어느 버튼으로 가입했는지 잊은 사용자를 위해 지난번 버튼을 표시한다 */}
          {provider === lastProvider && (
            <span className="pointer-events-none absolute -top-2 right-3" aria-hidden="true">
              <Badge variant="pointFilled" size="md">
                최근 사용
              </Badge>
            </span>
          )}
        </div>
      ))}
      {/* 확인 중 문구와 안내가 같은 자리를 써서 확인이 끝나도 버튼이 밀리지 않는다 */}
      <p role="status" className="text-center text-sm text-neutral-700">
        {restoring
          ? '로그인 상태를 확인하고 있어요.'
          : '처음이어도 괜찮아요. 로그인하면 가입이 이어져요.'}
      </p>
    </div>
  )
}

/** 버튼 목록이 준비되기 전의 자리 — 버튼 개수는 목록을 따라간다 */
export const SocialLoginListSkeleton = () => (
  <div className="flex w-full flex-col gap-3" aria-hidden="true">
    {SOCIAL_BUTTONS.map(({ provider }) => (
      <div key={provider} className="h-12 w-full animate-pulse rounded-md bg-neutral-100" />
    ))}
    {/* 버튼 아래 안내 한 줄 자리 */}
    <div className="h-5" />
  </div>
)
