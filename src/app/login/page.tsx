import { Suspense } from 'react'
import { cookies } from 'next/headers'
import Link from 'next/link'
import {
  isSocialProvider,
  ReactivateAccountPrompt,
  SocialLoginList,
  SocialProviderPrompt,
} from '@/features/auth'
import { AlertMessage } from '@/shared/ui'
import { CheckRoundedIcon } from '@/shared/assets'
import { normalizeReturnUrl } from '@/shared/lib/normalizeReturnUrl'
import { LAST_SOCIAL_PROVIDER_COOKIE } from '@/shared/lib/lastSocialProvider'
import { LoginScene } from './_ui/LoginScene'

/**
 * 소셜 로그인 페이지.
 *
 * 흐름:
 *   [이 페이지] 소셜 버튼 클릭
 *     → 백엔드 OAuth (/api/auth/{provider})
 *       → 기존 회원: /login/success (토큰 쿠키 저장 후 홈)
 *       → 신규 회원: /signup?tempId=... (회원가입 완료 플로우 — 유형 선택부터)
 *
 * 소셜 전용 서비스라 로그인 = 회원가입 진입점이 동일하다(별도 이메일/비밀번호 가입 없음).
 * GNB/모바일 메뉴의 "회원가입" 버튼도 이 페이지로 들어온다.
 *
 * ?signup=completed 로 들어오면 "가입은 끝났는데 토큰 쿠키 저장만 실패한" 경우다.
 *   (온보딩 마지막 단계의 saveAuthTokens 가 false 를 반환하면 여기로 보낸다)
 *
 * ?type=deleted_account 로 들어오면 탈퇴 계정으로 소셜 로그인한 경우다.
 *   - reactivationToken 이 함께 오면 → 복구 확인 모달 (ReactivateAccountPrompt)
 *   - 없으면(정지 계정 등 복구 불가) → error 사유만 안내
 *
 * ?error= 는 백엔드 콜백이 로그인을 막은 사유다. 탈퇴 계정 외의 사유(다른 소셜로 가입된
 * 이메일 등)는 지금까지 화면에 아무것도 뜨지 않아, 사용자는 왜 안 되는지 알 수 없었다.
 *
 * 화면은 위쪽 그림(LoginScene)과 아래 소셜 버튼으로 나뉜다 (#720). GNB 가 없어 '로그인 없이 둘러보기'가 홈으로 가는 길이다.
 */
const LoginPage = async ({
  searchParams,
}: {
  searchParams: Promise<{
    signup?: string
    returnUrl?: string
    error?: string
    type?: string
    provider?: string
  }>
}) => {
  const { signup, returnUrl: requestedReturnUrl, error, type, provider } = await searchParams
  const returnUrl = normalizeReturnUrl(requestedReturnUrl)
  // 탈퇴 계정은 ReactivateAccountPrompt 가 복구 모달로, 다른 소셜로 가입된 계정은
  // SocialProviderPrompt 가 그 제공자로 보내는 모달로 따로 안내한다.
  // 모르는 provider 는 모달이 뜨지 않으므로, 사유가 사라지지 않게 인라인으로 남긴다.
  const handledByModal = type === 'deleted_account' || isSocialProvider(provider)
  const loginError = handledByModal ? undefined : error
  const reviewHref =
    returnUrl === '/' ? '/login/review' : `/login/review?returnUrl=${encodeURIComponent(returnUrl)}`
  // 지난번에 로그인한 제공자 — 어느 버튼으로 가입했는지 잊은 사용자를 위해 '최근 사용' 으로 표시한다
  const lastProvider = (await cookies()).get(LAST_SOCIAL_PROVIDER_COOKIE)?.value
  const lastSocialProvider = isSocialProvider(lastProvider) ? lastProvider : undefined

  return (
    <main className="flex min-h-dvh flex-col bg-base-white">
      <LoginScene reviewHref={reviewHref} />

      <section aria-label="소셜 로그인" className="flex justify-center px-4 pb-6 tall:pb-8">
        <div className="flex w-full max-w-[31.25rem] flex-col gap-3">
          {signup === 'completed' && (
            <AlertMessage
              status="info"
              size="responsive"
              icon={CheckRoundedIcon}
              message="회원가입이 완료됐어요. 로그인만 다시 진행해주세요."
              className="justify-center"
            />
          )}

          {loginError && (
            <div role="alert">
              <AlertMessage status="error" size="responsive" message={loginError} />
            </div>
          )}

          {/* 탈퇴 계정 복구 안내 — useSearchParams 를 쓰므로 Suspense 필요 (Next 16) */}
          <Suspense fallback={null}>
            <ReactivateAccountPrompt />
          </Suspense>

          {/* 다른 소셜로 가입된 계정 — 그 제공자로 바로 보내는 모달 */}
          <Suspense fallback={null}>
            <SocialProviderPrompt />
          </Suspense>

          {/* SocialLoginList 는 useSearchParams(returnUrl) 를 쓰므로 Suspense 로 감싼다 (Next 16 요구사항) */}
          <Suspense fallback={<SocialLoginFallback />}>
            <SocialLoginList lastProvider={lastSocialProvider} />
          </Suspense>

          <Link
            href="/"
            className="mx-auto rounded p-2 text-sm font-medium text-neutral-700 focus-ring hover:text-neutral-850"
          >
            로그인 없이 둘러보기
          </Link>
        </div>
      </section>
    </main>
  )
}

const SocialLoginFallback = () => (
  <div className="flex w-full flex-col gap-3" aria-hidden="true">
    {Array.from({ length: 4 }, (_, index) => (
      <div key={index} className="h-12 w-full animate-pulse rounded-md bg-neutral-100" />
    ))}
    {/* 버튼 아래 안내 한 줄 자리 */}
    <div className="h-5" />
  </div>
)

export default LoginPage
