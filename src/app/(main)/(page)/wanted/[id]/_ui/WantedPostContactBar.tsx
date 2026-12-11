'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { breederQueries } from '@/entities/breeder'
import { wantedPostQueries } from '@/entities/wanted-post'
import { useCreateOrGetChatRoom } from '@/features/send-message'
import { normalizeApiError } from '@/shared/api'
import { AlertCircleIcon, InfoIcon } from '@/shared/assets'
import { useToast } from '@/shared/lib/useToast'
import type { WantedPost } from '@/shared/types'
import { AlertMessage, FooterCtaBar } from '@/shared/ui'
import { MyPetPickerDialog } from './MyPetPickerDialog'

/**
 * 분양 희망 글 하단 바 — 인증을 마친 브리더만 연락할 수 있다(서버도 같은 조건으로 막는다).
 * 인증 전 브리더에게는 인증 화면을 안내하고, 입양자·비로그인에게는 바를 두지 않는다.
 */
export const WantedPostContactBar = ({
  post,
  isBreeder,
}: {
  post: WantedPost
  isBreeder: boolean
}) => {
  const router = useRouter()
  const qc = useQueryClient()
  const toast = useToast()
  const [picking, setPicking] = useState(false)
  const { mutate: startChat, isPending } = useCreateOrGetChatRoom()

  const canContact = isBreeder && post.status === 'open'
  const { data: profile, isError } = useQuery({
    ...breederQueries.myProfile(),
    enabled: canContact,
    // 인증 승인이 바로 반영되게 들어올 때마다 확인한다
    refetchOnMount: 'always',
    throwOnError: false,
  })

  const contact = (petId?: string) => {
    setPicking(false)
    startChat(
      { wantedPostId: post.id, petId },
      {
        onSuccess: (room) => {
          void qc.invalidateQueries({ queryKey: wantedPostQueries.all() })
          router.push(`/chat?roomId=${room.roomId}`)
        },
        onError: (error) =>
          toast.error(normalizeApiError(error, '채팅방을 열지 못했습니다.').message),
      },
    )
  }

  // 인증 상태를 확인하지 못해도 버튼을 막지 않는다 — 연락할 수 없으면 서버가 이유를 알려 준다
  if (!canContact || (!profile && !isError)) return null

  if (profile && profile.verificationInfo.status !== 'approved') {
    return (
      <FooterCtaBar
        primary={{ label: '인증하러 가기', onClick: () => router.push('/profile/verification') }}
      >
        <AlertMessage
          size="responsive"
          icon={InfoIcon}
          message="브리더 인증을 마치면 연락할 수 있어요."
        />
      </FooterCtaBar>
    )
  }

  return (
    <>
      <FooterCtaBar
        secondary={{ label: '채팅하기', onClick: () => contact(), disabled: isPending }}
        primary={{ label: '내 아이 보내기', onClick: () => setPicking(true), disabled: isPending }}
      >
        {toast.current && (
          <AlertMessage
            status={toast.current.status}
            size="responsive"
            icon={AlertCircleIcon}
            message={toast.current.message}
            onClose={toast.hide}
          />
        )}
      </FooterCtaBar>
      <MyPetPickerDialog open={picking} onOpenChange={setPicking} onPick={contact} />
    </>
  )
}
