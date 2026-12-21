'use client'

import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { cn } from '@/shared/lib/cn'
import { iconButtonVariants } from './IconButton'

export const Dialog = DialogPrimitive.Root

export const DialogTrigger = DialogPrimitive.Trigger

export const DialogPortal = DialogPrimitive.Portal

export const DialogClose = DialogPrimitive.Close

// 기본 틀·닫기 버튼 없이 화면이 직접 꾸미는 대화상자용 원본 (돌봄 지도 길찾기 선택)
export const DialogBareOverlay = DialogPrimitive.Overlay
export const DialogBareContent = DialogPrimitive.Content
export const DialogBareTitle = DialogPrimitive.Title
export const DialogBareDescription = DialogPrimitive.Description

export const DialogOverlay = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      'fixed inset-0 z-modal bg-black/50 data-[state=closed]:opacity-0 data-[state=open]:opacity-100',
      className,
    )}
    {...props}
  />
))
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName

export const DialogContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    overlayClassName?: string
    closeDisabled?: boolean
  }
>(({ className, children, overlayClassName, closeDisabled, ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay className={overlayClassName} />
    {/* 화면보다 길면 안에서 스크롤한다. 앱은 하단 탭 바를 웹뷰 위에 그려서(data-native-tabs) 탭 바 위 영역의
        가운데에 두고 그 높이로 제한한다 — 아니면 아래쪽 버튼이 탭 바 뒤에 가려 누를 수 없다 (#834) */}
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        'fixed top-1/2 left-1/2 z-modal grid max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto overscroll-contain rounded-xl border border-neutral-150 bg-white p-5 shadow-[0_7px_7px_0_rgba(55,55,55,0.1)] duration-200 in-data-native-tabs:top-[calc((100dvh-var(--bottom-nav-space))/2)] in-data-native-tabs:max-h-[calc(100dvh-var(--bottom-nav-space)-2rem)] data-[state=closed]:opacity-0 data-[state=open]:opacity-100 tab:p-6',
        className,
      )}
      {...props}
    >
      {children}
      <div className="absolute top-4 right-4">
        <DialogPrimitive.Close
          disabled={closeDisabled}
          className={iconButtonVariants({ tone: 'muted', size: 'sm' })}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="size-4"
            aria-hidden
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
          <span className="sr-only">닫기</span>
        </DialogPrimitive.Close>
      </div>
    </DialogPrimitive.Content>
  </DialogPortal>
))
DialogContent.displayName = DialogPrimitive.Content.displayName

export const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex flex-col gap-1.5 text-center tab:text-left', className)} {...props} />
)

export const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn('flex flex-col-reverse gap-2 tab:flex-row tab:justify-end', className)}
    {...props}
  />
)

export const DialogTitle = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn('text-lg leading-[1.5] font-semibold text-neutral-850', className)}
    {...props}
  />
))
DialogTitle.displayName = DialogPrimitive.Title.displayName

export const DialogDescription = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('text-sm leading-[1.5] font-medium text-neutral-700', className)}
    {...props}
  />
))
DialogDescription.displayName = DialogPrimitive.Description.displayName
