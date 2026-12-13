'use client'

import { useState } from 'react'
import { normalizeApiError } from '@/shared/api'
import { AlertCircleIcon } from '@/shared/assets'
import { useToast } from '@/shared/lib/useToast'
import type { WantedPost } from '@/shared/types'
import { AlertMessage, CtaModal, FooterCtaBar } from '@/shared/ui'
import { useCompleteWantedPost } from '../api/wanted-post.mutations'

/** 내 분양 희망 글 하단 바 — 찾는 중인 글만 '입양 완료'로 바꿀 수 있다 (되돌릴 수 없음) */
export const WantedPostOwnerBar = ({ post }: { post: WantedPost }) => {
  const [confirming, setConfirming] = useState(false)
  const toast = useToast()
  const complete = useCompleteWantedPost(post.id)

  if (post.status !== 'open') return null

  const handleComplete = () => {
    setConfirming(false)
    complete.mutate(undefined, {
      onError: (error) => toast.error(normalizeApiError(error, '다시 시도해 주세요.').message),
    })
  }

  return (
    <>
      <FooterCtaBar
        primary={{
          label: '입양 완료',
          onClick: () => setConfirming(true),
          disabled: complete.isPending,
        }}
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

      <CtaModal
        open={confirming}
        onOpenChange={setConfirming}
        title="가족을 만났나요?"
        description="입양 완료로 바꾸면 되돌릴 수 없고 새 연락은 받지 않아요. 이미 열린 대화는 그대로 남아요."
        actions={[
          { label: '입양 완료', intent: 'primary', onClick: handleComplete },
          { label: '취소', intent: 'secondary', onClick: () => setConfirming(false) },
        ]}
      />
    </>
  )
}
