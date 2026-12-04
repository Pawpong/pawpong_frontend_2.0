import { createPageMetadata } from '@/shared/lib/metadata'

import Link from 'next/link'
import { ReviewLoginForm } from '@/features/auth'
import { cn } from '@/shared/lib/cn'
import { cafe24Proup } from '@/shared/lib/fonts'
import { normalizeReturnUrl, withReturnUrl } from '@/shared/lib/normalizeReturnUrl'
import { LogoButton } from '@/widgets/gnb'
import { PAGE_TITLE } from '@/shared/config'

export const metadata = createPageMetadata({ title: PAGE_TITLE.loginReview, noIndex: true })

export default async function ReviewLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ returnUrl?: string }>
}) {
  const returnUrl = normalizeReturnUrl((await searchParams).returnUrl)
  const loginHref = withReturnUrl('/login', returnUrl)

  return (
    <div className="flex min-h-dvh flex-col bg-base-white">
      <header className="h-12 shrink-0 bg-white pc:h-16">
        <div className="page-shell flex h-full items-center">
          <LogoButton />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[31.25rem] flex-1 flex-col px-4 py-8 tab:py-12">
        <div className="mb-8 rounded-xl border border-secondary-200 bg-secondary-50 px-5 py-6 text-center">
          <h1 className={cn(cafe24Proup.className, 'text-xl leading-relaxed text-neutral-850')}>
            {PAGE_TITLE.loginReview}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-neutral-700">
            앱 심사를 위해 전달받은 계정으로 로그인해 주세요.
            <br />
            일반 회원은 소셜 로그인을 이용해 주세요.
          </p>
        </div>
        <ReviewLoginForm returnUrl={returnUrl} />
        <Link
          href={loginHref}
          className="mx-auto mt-6 rounded px-2 py-2 text-sm text-neutral-700 underline underline-offset-4 focus-ring hover:text-neutral-850"
        >
          소셜 로그인으로 돌아가기
        </Link>
      </main>
    </div>
  )
}
