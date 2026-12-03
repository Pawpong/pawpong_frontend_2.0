'use client'

import { useQuery } from '@tanstack/react-query'
import { profileQueries } from '@/entities/profile'
import { MyHomeActivity } from '@/features/gamification'
import { NavigationBar } from '@/shared/ui'
import { MY_HOME_MANAGE_HREF } from '@/app/(main)/home/_lib/constants'
import { PAGE_TITLE } from '@/shared/config'

/** 마이홈 탭에서 옮겨 온 나의 활동. 마이홈 이름 앞 레벨 배지와 사이드바 '나의 활동' 링크가 여기로 온다. */
const MyActivityContent = () => {
  // 계정 전환 중 이전 세션이 붙지 않게 MyHomeActivity 가 내 프로필 ID 와 세션 소유자를 맞춰 본다
  const { data: myProfile } = useQuery({ ...profileQueries.me(), throwOnError: false })

  return (
    <div className="flex w-full flex-col">
      <NavigationBar title={PAGE_TITLE.myActivity} backHref={MY_HOME_MANAGE_HREF} />
      <MyHomeActivity userId={myProfile?.userId} />
    </div>
  )
}

export { MyActivityContent }
