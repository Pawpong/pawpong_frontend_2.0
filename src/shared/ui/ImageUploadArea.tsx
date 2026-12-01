'use client'

import { useRef, useState } from 'react'
import { SessionImage as Image } from './SessionImage'
import { tv } from '@/shared/lib/tv'
import { CloseIcon } from '@/shared/assets'
import { BREAKPOINTS } from '@/shared/lib/useBreakpoint'
import { ImageModal } from './ImageModal'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from './Dialog'
import { IconButton } from './IconButton'
import { ActionSheetItem } from './ActionSheetItem'
import { PhotoAddTile } from './PhotoAddTile'

const MAX_IMAGES = 10

// 올린 사진 칸 — 추가 칸(PhotoAddTile)과 크기·모서리를 맞춘다
const previewStyles = tv({
  base: 'relative shrink-0 overflow-hidden rounded-lg border border-neutral-150 bg-neutral-50',
  variants: { size: { sm: 'size-20', lg: 'size-25 pc:size-45' } },
})

interface ImageUploadAreaProps {
  /** sm: 커뮤니티 글쓰기(첫 사진이 대표) / lg: 분양글(대표사진을 고른다) */
  size: 'sm' | 'lg'
  disabled?: boolean
  accept?: string
  images: string[]
  onAdd: (files: FileList) => void
  onRemove: (index: number) => void
  /** 대표사진 인덱스 (옵션 — 넘기면 대표사진 기능 활성화) */
  representativeIndex?: number
  onSetRepresentative?: (index: number) => void
  /** 최대 이미지 수 */
  maxImages?: number
}

const ImageUploadArea = ({
  images,
  onAdd,
  onRemove,
  representativeIndex,
  onSetRepresentative,
  maxImages = MAX_IMAGES,
  size,
  disabled = false,
  accept = 'image/*',
}: ImageUploadAreaProps) => {
  const isComposer = size === 'sm'
  const counter = `${images.length}/${maxImages}`
  const inputRef = useRef<HTMLInputElement>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [modalIndex, setModalIndex] = useState(0)
  const [actionDialogOpen, setActionDialogOpen] = useState(false)
  const [actionIndex, setActionIndex] = useState(0)

  const [desktopModalOpen, setDesktopModalOpen] = useState(false)
  const [desktopModalIndex, setDesktopModalIndex] = useState(0)

  const hasRepresentative = representativeIndex !== undefined

  const handleClick = () => {
    inputRef.current?.click()
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onAdd(e.target.files)
      e.target.value = ''
    }
  }

  const isTabletUp = () => window.matchMedia(`(min-width: ${BREAKPOINTS.tab}px)`).matches

  const handleImageClick = (index: number) => {
    if (hasRepresentative) {
      if (isTabletUp()) {
        setDesktopModalIndex(index)
        setDesktopModalOpen(true)
      } else {
        setActionIndex(index)
        setActionDialogOpen(true)
      }
    } else {
      setModalIndex(index)
      setModalOpen(true)
    }
  }

  const isRepresentative = (index: number) => hasRepresentative && representativeIndex === index

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {(!isComposer || images.length < maxImages) && (
          <PhotoAddTile
            size={size}
            counter={counter}
            aria-label={`사진 추가 (${counter})`}
            onClick={handleClick}
            disabled={disabled || images.length >= maxImages}
          />
        )}

        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple
          disabled={disabled}
          className="hidden"
          onChange={handleChange}
        />

        {/* Image Previews */}
        {images.map((src, index) => (
          <div key={src} className={previewStyles({ size })}>
            <button
              type="button"
              disabled={disabled}
              className="size-full focus-ring-inset"
              onClick={() => handleImageClick(index)}
              aria-label={`이미지 ${index + 1} ${isComposer && index === 0 ? '대표 이미지' : isRepresentative(index) ? '대표사진' : '미리보기'}`}
            >
              <Image
                src={src}
                alt={`업로드 이미지 ${index + 1}`}
                fill
                loading={index === 0 ? 'eager' : 'lazy'}
                sizes={isComposer ? '80px' : '(min-width: 1440px) 180px, 100px'}
                className="object-cover"
              />
            </button>

            {/* 대표 이미지 라벨 — 등록 순서상 첫 번째 이미지 (글쓰기 전용) */}
            {isComposer && index === 0 && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center bg-black/60 px-2.5 py-0.5 pc:py-1">
                <span className="text-[0.625rem] font-medium text-white pc:text-xs">
                  대표 이미지
                </span>
              </div>
            )}

            {/* 대표사진 뱃지 */}
            {isRepresentative(index) && (
              <div className="pointer-events-none absolute bottom-0 left-1/2 flex h-[1.125rem] w-[3.813rem] -translate-x-1/2 items-center justify-center bg-[#929292] tab:left-0 tab:h-[2.188rem] tab:w-full tab:translate-x-0 tab:gap-[0.625rem] tab:bg-text-primary tab:p-[0.625rem]">
                <span className="text-[0.625rem] font-semibold text-white tab:text-base tab:font-bold">
                  대표사진
                </span>
              </div>
            )}

            {/* 삭제 버튼 (X) */}
            <span className="absolute top-1 right-1">
              <IconButton
                tone="surface"
                size="xs"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation()
                  onRemove(index)
                }}
                aria-label={`이미지 ${index + 1} 삭제`}
              >
                <CloseIcon className="size-3 pc:size-3.5" />
              </IconButton>
            </span>
          </div>
        ))}
      </div>

      {/* Desktop Image Preview Modal (기본 모드) */}
      {!hasRepresentative && (
        <ImageModal
          images={images}
          initialIndex={modalIndex}
          open={modalOpen}
          onOpenChange={setModalOpen}
          onDelete={onRemove}
        />
      )}

      {/* 대표사진 모바일 액션 모달 */}
      {hasRepresentative && (
        <Dialog open={actionDialogOpen} onOpenChange={setActionDialogOpen}>
          <DialogPortal>
            <DialogOverlay />
            <DialogContent className="fixed top-1/2 left-1/2 z-modal w-[16rem] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl bg-white">
              <DialogTitle className="sr-only">이미지 옵션</DialogTitle>
              <div className="flex flex-col">
                {!isRepresentative(actionIndex) && (
                  <DialogClose asChild>
                    <ActionSheetItem onClick={() => onSetRepresentative?.(actionIndex)}>
                      대표사진으로 변경
                    </ActionSheetItem>
                  </DialogClose>
                )}
                <DialogClose asChild>
                  <ActionSheetItem tone="danger" onClick={() => onRemove(actionIndex)}>
                    이미지 삭제
                  </ActionSheetItem>
                </DialogClose>
                <DialogClose asChild>
                  <ActionSheetItem>취소</ActionSheetItem>
                </DialogClose>
              </div>
            </DialogContent>
          </DialogPortal>
        </Dialog>
      )}

      {/* 대표사진 데스크탑 이미지 모달 */}
      {hasRepresentative && (
        <ImageModal
          images={images}
          initialIndex={desktopModalIndex}
          open={desktopModalOpen}
          onOpenChange={setDesktopModalOpen}
          onDelete={onRemove}
          onSetRepresentative={onSetRepresentative}
          representativeIndex={representativeIndex}
        />
      )}
    </div>
  )
}

export { ImageUploadArea }
