'use client'

import type { ReactNode } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { CloseIcon } from '@/shared/assets'
import { cn } from '@/shared/lib/cn'
import { Dialog, DialogClose, DialogOverlay, DialogPortal } from './Dialog'
import { iconButtonVariants } from './IconButton'

interface MediaDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  children: ReactNode
  /** 사진 뷰어처럼 내용 높이에 맞출 때. 기본은 고정 높이(게시글 모달의 댓글 스크롤용) */
  fitContent?: boolean
  className?: string
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>
}

/** 사진·게시글 모달의 공통 표면과 헤더. 본문만 각 뷰어에서 구성한다. */
export const MediaDialog = ({
  open,
  onOpenChange,
  title,
  children,
  fitContent = false,
  className,
  onKeyDown,
}: MediaDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        aria-describedby={undefined}
        onKeyDown={onKeyDown}
        className={cn(
          // 앱 탭 바가 보이면 그 위 영역의 가운데에 두고 그 높이로 제한한다 — 아래 댓글 입력창이 가려졌다 (#840)
          'fixed top-[calc(50%-var(--native-tab-space)/2)] left-1/2 z-modal flex w-[calc(100vw-2rem)] max-w-5xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-neutral-150 bg-white text-neutral-850 shadow-lg',
          // 두 사진 뷰어가 각자 덮어쓰던 높이 규칙을 prop 으로
          fitContent
            ? 'max-h-[calc(100dvh-2rem-var(--native-tab-space))]'
            : 'h-[min(44rem,calc(100dvh-2rem-var(--native-tab-space)))]',
          className,
        )}
      >
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 px-5 tab:px-6">
          <DialogPrimitive.Title className="font-cafe24 text-body-xl text-primary-700">
            {title}
          </DialogPrimitive.Title>
          <DialogClose
            aria-label="닫기"
            className={iconButtonVariants({ tone: 'muted', edge: 'end' })}
          >
            <CloseIcon className="size-5" />
          </DialogClose>
        </header>
        {children}
      </DialogPrimitive.Content>
    </DialogPortal>
  </Dialog>
)
