'use client'

import { ChatPrivacySetting } from '@/features/chat-directory'
import { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { AlertCircleIcon, CheckIcon } from '@/shared/assets'
import { profileQueries } from '@/entities/profile'
import { useDeleteAdopterAccount } from '@/features/adopter'
import { useLogoutAndRedirect } from '@/features/auth'
import { useDeleteBreederAccount } from '@/features/breeder'
import { normalizeApiError } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { useToast } from '@/shared/lib/useToast'
import { WithdrawReason } from '@/shared/types'
import { MY_HOME_MANAGE_HREF } from '@/app/(main)/home/_lib/constants'
import {
  AlertMessage,
  PageShell,
  CtaModal,
  MENU_PRESSABLE,
  MENU_ROW,
  MenuGroup,
  MenuLinkRow,
  MenuRowArrow,
  NavigationBar,
  ProfileAvatar,
  type MenuLink,
} from '@/shared/ui'
import { PAGE_TITLE } from '@/shared/config'

interface SettingsContentProps {
  userRole: 'adopter' | 'breeder'
}

// 신청·후기는 두 역할 모두에게 보인다 (전체 메뉴·마이홈과 같음) — 입양자는 보낸 신청·후기,
// 브리더는 받은 신청·후기(와 예전에 보낸 기록)를 본다
const ACTIVITY_LINKS: MenuLink[] = [
  { href: '/notifications', label: '알림센터' },
  { href: '/activity', label: '신청·후기 내역' },
]

// 웹은 푸터에 같은 링크가 있고, 푸터를 숨기는 앱에서만 이 묶음을 보여준다
const INFO_LINKS: MenuLink[] = [
  { href: '/about', label: '서비스 소개' },
  { href: '/faq', label: '자주 묻는 질문' },
  { href: '/terms-of-service', label: '이용약관' },
  { href: '/terms-of-privacy', label: '개인정보처리방침' },
]

// 기존 탈퇴는 복구 가능한 이용 중지다. 영구삭제는 별도 경로에서 명시적으로 요청한다.
const LEAVE_DESCRIPTION = (
  <>
    계정 이용을 중지하고 로그아웃해요.
    <br />
    이후 소셜 로그인으로 복구할 수 있으며,
    <br />
    개인정보 영구삭제는 별도로 요청할 수 있어요.
  </>
)

// 목록 밖 작은 글자 링크 (탈퇴하기·계정 영구삭제)
const FOOT_LINK =
  'flex min-h-11 items-center rounded px-3 text-body-sm font-medium text-neutral-700 underline-offset-4 focus-ring hover:underline disabled:opacity-50'

/** 맨 위 내 프로필 — 누르면 프로필 수정으로 간다 (토스 설정의 내 정보 카드) */
const ProfileSummary = ({ userRole }: SettingsContentProps) => {
  const { data: me } = useQuery({ ...profileQueries.me(), throwOnError: false })
  return (
    <section>
      <Link
        href="/profile/edit"
        className={cn('flex items-center gap-4 px-5 py-5', MENU_PRESSABLE)}
      >
        <ProfileAvatar size="large" src={me?.profileImageUrl} alt="" />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate font-cafe24 text-body-xl text-neutral-850">
            {me?.nickname ?? '내 프로필'}
          </span>
          <span className="text-body-md font-medium text-neutral-700">
            {userRole === 'breeder' ? '브리더' : '입양자'} · 프로필 수정
          </span>
        </span>
        <MenuRowArrow />
      </Link>
    </section>
  )
}

const SettingsContent = ({ userRole }: SettingsContentProps) => {
  const { logoutAndRedirect, isPending } = useLogoutAndRedirect()
  const toast = useToast()
  const [showLeave, setShowLeave] = useState(false)
  const isBreeder = userRole === 'breeder'
  const deleteAccount = useDeleteAdopterAccount()
  const deleteBreederAccount = useDeleteBreederAccount()
  const isLeavePending = deleteAccount.isPending || deleteBreederAccount.isPending

  // 탈퇴: 사유를 묻지 않고 바로 요청 — 프로필 편집의 탈퇴와 같은 정책(API가 reason을 필수로 받아 'other'로 보낸다)
  // 탈퇴 성공 뒤에는 반드시 세션을 끊는다 (프로필 편집과 같은 이유 — 남은 쿠키로 로그인된 것처럼 보이는 것 방지)
  const handleLeave = async () => {
    setShowLeave(false)
    try {
      if (isBreeder) {
        await deleteBreederAccount.mutateAsync({ reason: 'other' })
      } else {
        await deleteAccount.mutateAsync({ reason: WithdrawReason.OTHER })
      }
      logoutAndRedirect()
    } catch (error) {
      toast.error(normalizeApiError(error, '탈퇴를 처리하지 못했어요.').message)
    }
  }

  return (
    <div>
      <NavigationBar title={PAGE_TITLE.settings} backHref={MY_HOME_MANAGE_HREF} />

      {/* 흰 바탕 목록 — 묶음 사이는 여백만 둔다 */}
      <div className="frame-bleed-edge flex flex-col gap-3 tab:mx-0 tab:gap-4">
        <ProfileSummary userRole={userRole} />

        <MenuGroup title="알림·활동">
          {ACTIVITY_LINKS.map((item) => (
            <MenuLinkRow key={item.href} {...item} />
          ))}
        </MenuGroup>

        <MenuGroup title="공개 범위">
          <ChatPrivacySetting />
          <MenuLinkRow href="/account/content-rights" label="게시물 앱 표시 동의" />
        </MenuGroup>

        <MenuGroup title="정보" className="hidden in-data-app:block">
          {INFO_LINKS.map((item) => (
            <MenuLinkRow key={item.href} {...item} />
          ))}
        </MenuGroup>

        <MenuGroup>
          <button
            type="button"
            onClick={logoutAndRedirect}
            disabled={isPending}
            className={MENU_ROW}
          >
            <span className="text-body-lg font-medium text-neutral-850">
              {isPending ? '로그아웃하는 중…' : '로그아웃'}
            </span>
          </button>
        </MenuGroup>

        {/* 자주 쓰지 않고 되돌리기 어려운 계정 정리는 목록 밖 작은 글자로 둔다 */}
        <div className="flex items-center justify-center gap-1 px-5 pt-1">
          <button
            type="button"
            onClick={() => setShowLeave(true)}
            disabled={isLeavePending}
            className={FOOT_LINK}
          >
            탈퇴하기
          </button>
          <span aria-hidden className="text-body-sm text-neutral-300">
            |
          </span>
          <Link href="/account/delete" className={FOOT_LINK}>
            계정 영구삭제
          </Link>
        </div>
      </div>

      {toast.current && (
        <PageShell className="fixed inset-x-0 bottom-[calc(1rem+var(--native-tab-space))] z-header">
          <AlertMessage
            status={toast.current.status}
            size="responsive"
            icon={toast.current.status === 'error' ? AlertCircleIcon : CheckIcon}
            message={toast.current.message}
            onClose={toast.hide}
          />
        </PageShell>
      )}

      {/* 계정 탈퇴 확인 (디자인 2145-193207 / 모바일·탭 2145-193342) — 프로필 편집과 같은 모달 */}
      <CtaModal
        open={showLeave}
        onOpenChange={setShowLeave}
        icon={null}
        showClose={false}
        direction="responsive-reverse"
        title="포퐁을 떠나실 건가요?"
        description={LEAVE_DESCRIPTION}
        actions={[
          { label: '계정 탈퇴', intent: 'secondary', onClick: handleLeave },
          { label: '다시 생각해볼게요', intent: 'primary', onClick: () => setShowLeave(false) },
        ]}
      />
    </div>
  )
}

export { SettingsContent }
