'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { breederQueries, toDisplayVerificationStatus } from '@/entities/breeder'
import { useOnboarding } from '../model/OnboardingContext'
import { cn } from '@/shared/lib/cn'
import { STEP_LAYOUT } from '../model/stepLayout'
import { StepLayout } from './StepLayout'
import { StepTitle } from './StepTitle'
import { StepNavButtons } from './StepNavButtons'

/** 브리더는 가입 직후 인증 상태에 따라 안내가 다르다 (번호 인증 성공 / 서류 심사 대기 / 인증 전) */
const BREEDER_COPY = {
  approved: {
    title: '가입과 인증이 완료되었어요',
    subtitle: '이제 탐색에 노출되고 입양 신청을 받을 수 있어요.',
  },
  pending: {
    title: '가입이 완료되었어요',
    subtitle:
      '올린 서류를 확인한 뒤 결과를 알려드릴게요. 허가번호가 있다면 바로 인증할 수도 있어요.',
  },
  not_submitted: {
    title: '가입이 완료되었어요',
    subtitle:
      '아직 브리더 인증 전이에요. 인증을 마쳐야 탐색에 노출되고 입양 신청을 받을 수 있어요.',
  },
} as const

const CompleteStep = () => {
  const router = useRouter()
  const { userType } = useOnboarding()
  // 개인정보 입력값은 finishRegistration에서 이미 비웠다. 완료 표시는 새 소셜
  // 세션이 시작될 때 초기화한다. 이동 전에 지우면 아직 마운트된 가입 가드가
  // 미완료로 판단해 홈 이동과 경쟁하며 /signup으로 돌려보낸다.
  const isBreeder = userType === 'breeder'
  const { data } = useQuery({
    ...breederQueries.myProfile(),
    enabled: isBreeder,
    throwOnError: false,
  })
  const status = data && toDisplayVerificationStatus(data.verificationInfo)
  const breederCopy =
    status === 'approved' || status === 'pending' || status === 'not_submitted'
      ? BREEDER_COPY[status]
      : null
  // 인증을 안 끝낸 브리더는 인증 화면을 먼저 권한다
  const needsVerification = status === 'pending' || status === 'not_submitted'

  return (
    <StepLayout className="flex-1">
      <StepTitle
        subtitle={
          breederCopy?.subtitle ?? '포퐁에 오신 걸 환영해요. 이제 새로운 만남을 시작해보세요.'
        }
      >
        {breederCopy?.title ?? '가입이 완료되었어요'}
      </StepTitle>

      <div className={cn('flex flex-col items-center py-6', STEP_LAYOUT.content)}>
        <div className="h-[17.3125rem] w-full overflow-hidden rounded-2xl bg-secondary-100">
          <Image
            src="/images/onboarding/onboarding-banner-small.svg"
            alt="가입완료 배너"
            width={238}
            height={277}
            className="size-full object-cover tab:hidden"
            priority
          />
          <Image
            src="/images/onboarding/onboarding-banner.svg"
            alt="가입완료 배너"
            width={621}
            height={277}
            className="hidden size-full object-cover tab:block"
            priority
          />
        </div>
      </div>

      {needsVerification ? (
        <StepNavButtons
          onNext={() => router.replace('/profile/verification')}
          nextLabel="브리더 인증하러 가기"
          onBack={() => router.replace('/')}
          backLabel="나중에 할게요"
        />
      ) : (
        <StepNavButtons
          onNext={() => {
            router.replace('/')
          }}
          nextLabel="홈으로"
        />
      )}
    </StepLayout>
  )
}

export { CompleteStep }
