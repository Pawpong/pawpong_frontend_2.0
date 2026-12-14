'use client'

import * as DialogPrimitive from '@radix-ui/react-dialog'
import { CloseIcon } from '@/shared/assets'
import { cn } from '@/shared/lib/cn'
import { Dialog, DialogOverlay, DialogPortal } from './Dialog'
import { ActionSheetItem } from './ActionSheetItem'
import { IconButton } from './IconButton'

/* 공통 바텀시트 (Figma 2147-196483)
   - 하단에서 올라오는 액션 시트. 주로 모바일·탭에서 사용
   - 상단: 제목 + X 닫기
   - actions: 한 박스에 묶여 구분선으로 나뉘는 액션 목록
   - cancel: 별도 박스로 분리된 취소 버튼 (라벨 가변) */

interface BottomSheetAction {
  label: string
  onClick: () => void
}

interface BottomSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 상단 제목 (Body lg bold) */
  title: string
  /** 묶음 액션 목록 — 하나의 박스에 구분선으로 나뉘어 표시 */
  actions: BottomSheetAction[]
  /** 취소 버튼 라벨 (기본 "취소"). null이면 취소 박스 숨김 */
  cancelLabel?: string | null
  className?: string
}

// 시트 안 액션 텍스트 버튼 — 라벨/동작만 가변
const BottomSheet = ({
  open,
  onOpenChange,
  title,
  actions,
  cancelLabel = '취소',
  className,
}: BottomSheetProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        aria-describedby={undefined}
        className={cn(
          // 앱은 하단 탭 바를 웹 위에 그린다 — 그 높이만큼 띄워야 취소 버튼이 가리지 않는다
          'fixed inset-x-0 bottom-0 z-modal flex flex-col rounded-t-[1.25rem] bg-white shadow-[0_-0.4375rem_0.4375rem_0_rgba(55,55,55,0.1)] transition-transform duration-200 in-data-native-tabs:pb-[calc(4.75rem+env(safe-area-inset-bottom))] data-[state=closed]:translate-y-full data-[state=open]:translate-y-0',
          className,
        )}
      >
        {/* 상단: 제목 + X 닫기 */}
        <div className="flex items-center gap-2 border-b border-neutral-150 px-4 pt-5 pb-2">
          <DialogPrimitive.Title className="flex-1 text-base leading-[1.5] font-semibold text-neutral-850">
            {title}
          </DialogPrimitive.Title>
          <DialogPrimitive.Close asChild>
            <IconButton size="xs" aria-label="닫기">
              <CloseIcon className="size-[1.125rem]" />
            </IconButton>
          </DialogPrimitive.Close>
        </div>

        {/* 본문: 묶음 액션 박스 + 취소 박스 */}
        <div className="flex flex-col gap-3 px-4 py-3">
          <div className="flex flex-col overflow-hidden rounded-lg bg-neutral-50">
            {actions.map((action) => (
              <ActionSheetItem key={action.label} onClick={action.onClick}>
                {action.label}
              </ActionSheetItem>
            ))}
          </div>

          {cancelLabel && (
            <div className="overflow-hidden rounded-lg bg-neutral-50">
              <DialogPrimitive.Close asChild>
                <ActionSheetItem>{cancelLabel}</ActionSheetItem>
              </DialogPrimitive.Close>
            </div>
          )}
        </div>
      </DialogPrimitive.Content>
    </DialogPortal>
  </Dialog>
)

export { BottomSheet, type BottomSheetAction }
