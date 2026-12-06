'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { profileQueries } from '@/entities/profile'
import { adopterQueries } from '@/entities/adopter'
import { breederQueries } from '@/entities/breeder'
import { useAuthStatus } from '@/shared/lib/useAuthStatus'
import {
  classifyLoadError,
  isUnavailable,
  readLoadResult,
  transientQueryRecoveryOptions,
} from '@/shared/api'
import { LoadErrorState } from '@/shared/ui'
import { HOME_LOAD_ERROR_CLASS, homeLoadErrorProps } from '../_lib/homeLoadError'
import { UserHomeContent } from './UserHomeContent'
import { BreederHomeContent } from './BreederHomeContent'
import { HomeSkeleton } from '../../_ui/HomeSkeleton'

interface UserHomeRouterProps {
  userId: string
}

const UserHomeRouter = ({ userId }: UserHomeRouterProps) => {
  const router = useRouter()
  const { isLoggedIn } = useAuthStatus()
  const myProfileQuery = useQuery({
    ...profileQueries.me(),
    ...transientQueryRecoveryOptions,
    enabled: isLoggedIn,
    refetchOnMount: 'always',
    throwOnError: false,
  })
  const { data: myProfile, isPending: isMyProfilePending } = myProfileQuery
  const isMine = myProfile?.userId === userId

  // 서버(ServerPrefetch)가 브리더 프로필을 받아 왔으면 브리더다 — 입양자 조회(브리더 ID 면 400)를
  // 기다리지 않고 바로 브리더 홈을 그린다. 조회는 BreederHomeContent 가 하므로 여기서는 캐시만 본다.
  const { data: cachedBreeder } = useQuery({
    ...breederQueries.publicProfile(userId),
    enabled: false,
  })
  const knownBreeder = !!cachedBreeder && !isUnavailable(cachedBreeder)

  const adopterProfileQuery = useQuery({
    ...adopterQueries.publicProfile(userId),
    ...transientQueryRecoveryOptions,
    // 내 홈이면 곧바로 /home 으로 보내므로 조회할 필요가 없다 (브리더 ID 로 조회하면 400)
    enabled: !!userId && !isMine && !knownBreeder,
    refetchOnMount: 'always',
    throwOnError: false,
  })
  const { error: adopterError } = adopterProfileQuery
  const { content: adopterProfile, view: adopterView } = readLoadResult(
    adopterProfileQuery.data,
    adopterError,
  )

  // 입양자 조회가 '입양자 아님'(없는 ID 면 404 → 없음 값, 브리더 ID 면 400 오류)이면 브리더 조회로 넘어간다.
  // 401·403·429·5xx·네트워크는 브리더로 오판하지 않고 그 안내를 보인다.
  const isNotAdopter = adopterView === 'gone' || classifyLoadError(adopterError) === 'badRequest'

  useEffect(() => {
    if (isMine) router.replace('/home')
  }, [isMine, router])

  // 로그인 사용자는 본인 여부 판정이 끝나기 전 방문자 액션을 노출하지 않는다.
  if (isLoggedIn && isMyProfilePending) return <HomeSkeleton />
  if (isMine) return null

  // /profile/me 실패로는 화면을 막지 않는다. 이 값은 '내 홈인지' 판정에만 쓰이는데,
  // 서버가 브리더 계정에 간헐적으로 400 을 내면서 남의 브리더홈까지 통째로 막혔다.
  // 본인 홈을 URL 로 직접 연 경우에만 즐겨찾기 버튼이 잠깐 보일 수 있고,
  // transientQueryRecoveryOptions 로 재조회가 성공하면 /home 으로 리다이렉트된다.
  // (신고 버튼은 쿠키의 userRole 로 이미 막혀 있어 이 경로와 무관하다)

  // 보던 입양자 홈이 다시 받다 404 면 프로필이 '없음' 값으로 바뀌어 아래 브리더 조회로 넘어간다 —
  // 브리더도 없으면(400) '찾을 수 없는 홈'. 일시 실패(5xx)는 프로필이 남아 UserHomeContent 가 작게 알린다
  if (adopterProfile) {
    return <UserHomeContent userId={userId} />
  }

  // 서버가 브리더 프로필을 받아 왔거나, 입양자 조회가 '입양자 아님'으로 끝났으면 브리더다
  const isBreeder = knownBreeder || isNotAdopter
  if (isBreeder) {
    return <BreederHomeContent userId={userId} />
  }

  if (adopterView) {
    return (
      <LoadErrorState
        {...homeLoadErrorProps(
          userId,
          adopterView,
          () => void adopterProfileQuery.refetch(),
          adopterProfileQuery.isFetching,
        )}
        className={HOME_LOAD_ERROR_CLASS}
      />
    )
  }

  return <HomeSkeleton />
}

export { UserHomeRouter }
