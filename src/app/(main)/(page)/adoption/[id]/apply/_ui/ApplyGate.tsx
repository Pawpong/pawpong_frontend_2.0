'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AsyncState, DetailLink, LoadErrorState } from '@/shared/ui'
import { adopterQueries } from '@/entities/adopter'
import { adoptionQueries } from '@/entities/adoption'
import { useAuthStatus } from '@/shared/lib/useAuthStatus'
import { useAuthReadSession } from '@/shared/lib/useAuthReadSession'
import { readLoadResult, type AuthReadSession } from '@/shared/api'
import type { AdoptionDetailDto } from '@/shared/types'
import { mapAdoptionDetail } from '../../_lib/mapAdoptionDetail'
import { ApplicationForm } from './ApplicationForm'

const STATE_AREA = 'min-h-[50dvh]'

const Blocked = ({ message, href, label }: { message: string; href: string; label: string }) => (
  <AsyncState
    status="empty"
    message={message}
    action={<DetailLink href={href} label={label} className="min-h-11" />}
    className={STATE_AREA}
  />
)

/** 신청할 수 없는 사유 — 상세 화면의 신청 버튼과 같은 순서·문구 (이미 신청 → 분양 완료·예약 중) */
const blockOf = (detail: AdoptionDetailDto) => {
  if (detail.myApplicationId)
    return {
      message: '이미 신청한 개체예요.',
      href: `/activity/applications/${detail.myApplicationId}`,
      label: '내 신청서 보기',
    }
  const back = { href: `/adoption/${detail.listingId}`, label: '분양글로 돌아가기' }
  if (detail.status === 'adopted') return { message: '분양이 완료된 개체예요.', ...back }
  if (detail.status === 'reserved') return { message: '예약 중인 개체예요.', ...back }
  return null
}

/**
 * 신청서를 열어도 되는지 들어올 때 한 번 판단한다 — 상세 화면은 버튼을 끄지만 신청 주소로 바로 들어오면
 * (뒤로 가기·공유 링크·열어 둔 채 분양이 끝남) 긴 신청서를 다 쓴 뒤에야 서버가 거절했다.
 * 같은 브리더의 다른 개체에 대기 중인 신청이 있을 때의 409 는 서버 규칙이라 제출할 때 서버 문구로 알린다.
 */
const ApplyGate = ({ petId }: { petId: string }) => {
  // 다른 탭에서 계정이 바뀌면 처음부터 다시 판단한다 — 쓰던 신청서는 앞 계정의 것이라 새 계정에 넘기지 않는다
  const session = useAuthReadSession()
  return <ApplyGateForSession key={session?.scope ?? 'guest'} petId={petId} session={session} />
}

const ApplyGateForSession = ({
  petId,
  session,
}: {
  petId: string
  session: AuthReadSession | null
}) => {
  const { userRole } = useAuthStatus()
  // 입양 신청은 입양자만 — 현재 제품 정책(상세 화면도 브리더에게 신청 버튼을 내린다)
  const isBreeder = userRole === 'breeder'

  // 확인된 로그인으로 받은 상세만 쓴다 — 만료된 토큰이면 상세는 익명으로 200 을 줘 내 신청 정보가 빠진다.
  // 프로필 조회는 401 이면 토큰을 갱신하거나 로그인으로 보내므로, 그게 끝난 뒤에 상세를 받는다.
  // 들어온 뒤 실제로 받은 응답이어야 한다(isFetchedAfterMount) — 오프라인이면 조회가 멈춘 채 예전 캐시로
  // 성공처럼 보여(isFetching false) 로그인 확인 전에 상세를 받게 된다
  const profile = useQuery({
    ...adopterQueries.profile(),
    refetchOnMount: 'always',
    throwOnError: false,
    enabled: !isBreeder,
  })
  const check = useQuery({
    ...adoptionQueries.applyCheck(petId, session),
    enabled: !isBreeder && profile.isSuccess && profile.isFetchedAfterMount && !profile.isFetching,
  })

  // 한 번 열린 신청서는 다시 판단하지 않는다 — 작성 중에 재조회 결과로 화면을 바꾸면 입력이 사라진다.
  // 작성 중 바뀐 상태(분양 완료·중복)는 제출할 때 서버가 거절하고 입력은 남는다
  const [opened, setOpened] = useState<AdoptionDetailDto | null>(null)
  if (opened) return <ApplicationForm detail={opened} session={session} />

  if (isBreeder)
    return (
      <Blocked
        message="입양 신청은 입양자만 할 수 있어요."
        href={`/adoption/${petId}`}
        label="분양글로 돌아가기"
      />
    )

  if (profile.isError && !profile.isFetching)
    return (
      <AsyncState
        status="error"
        message="신청자 정보를 불러오지 못했어요."
        onRetry={() => void profile.refetch()}
        className={STATE_AREA}
      />
    )

  const { content: pet, view } = readLoadResult(check.data, check.error)
  if (!pet && view)
    return (
      <LoadErrorState
        view={view}
        goneMessage="삭제되었거나 찾을 수 없는 분양글이에요."
        exit={{ label: '분양 둘러보기', href: '/explore?type=adoption' }}
        failedMessage="분양글을 불러오지 못했어요."
        onRetry={() => void check.refetch()}
        isRetrying={check.isFetching}
        returnUrl={`/adoption/${petId}/apply`}
      />
    )
  if (!pet)
    return (
      <AsyncState status="loading" message="분양글을 확인하는 중이에요." className={STATE_AREA} />
    )

  const detail = mapAdoptionDetail(pet)
  const block = blockOf(detail)
  if (block) return <Blocked {...block} />

  setOpened(detail)
  return <ApplicationForm detail={detail} session={session} />
}

export { ApplyGate }
