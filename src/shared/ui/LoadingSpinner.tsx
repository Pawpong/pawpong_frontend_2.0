import type { ReactNode } from 'react'
import { tv } from '@/shared/lib/tv'
import { cn } from '@/shared/lib/cn'

const paw = tv({
  base: 'relative inline-block shrink-0',
  variants: {
    size: {
      sm: 'size-4',
      md: 'size-10',
    },
  },
  defaultVariants: { size: 'md' },
})

// 발가락 네 개의 자리(퍼센트)와 튀는 순서. 순서가 고정이라 ISR 출력에도 매번 같은 값이 나온다.
const TOES = [
  { position: 'left-[2%] top-[30%]', delay: '[animation-delay:0ms]' },
  { position: 'left-[24%] top-[6%]', delay: '[animation-delay:150ms]' },
  { position: 'left-[52%] top-[6%]', delay: '[animation-delay:300ms]' },
  { position: 'left-[74%] top-[30%]', delay: '[animation-delay:450ms]' },
] as const

interface LoadingSpinnerProps {
  /** 화면 낭독기에만 읽히는 안내 문구 */
  label?: ReactNode
  size?: 'sm' | 'md'
  /** 화면에도 문구를 함께 보여줄지 (버튼 안 짧은 상태 등) */
  showLabel?: boolean
  className?: string
}

/** 발바닥 젤리를 그리는 순수 장식. 버튼 안처럼 상태 알림이 따로 있는 곳에서 쓴다. */
const PawMark = ({ size, className }: Pick<LoadingSpinnerProps, 'size' | 'className'>) => (
  <span aria-hidden className={cn(paw({ size }), className)}>
    {TOES.map(({ position, delay }) => (
      <span
        key={position}
        className={cn(
          'absolute size-[24%] animate-paw-step rounded-full bg-primary-400 motion-reduce:animate-none motion-reduce:opacity-100',
          position,
          delay,
        )}
      />
    ))}
    {/* 큰 젤리(발바닥) */}
    <span className="absolute bottom-[4%] left-[22%] h-[44%] w-[56%] rounded-[50%_50%_45%_45%] bg-primary-500" />
  </span>
)

/**
 * 포퐁 공통 로딩 표시. 발가락 젤리가 차례로 통통 튀고, 움직임을 줄인 환경에서는 멈춘 발바닥만 보인다.
 * 안내 문구는 기본적으로 화면 낭독기에만 읽힌다.
 */
const LoadingSpinner = ({
  label = '불러오는 중이에요.',
  size = 'md',
  showLabel = false,
  className,
}: LoadingSpinnerProps) => (
  <div
    role="status"
    aria-live="polite"
    className={cn('flex flex-col items-center justify-center gap-3 text-center', className)}
  >
    <PawMark size={size} />
    <span className={showLabel ? 'text-sm font-medium text-neutral-700' : 'sr-only'}>{label}</span>
  </div>
)

export { LoadingSpinner, PawMark }
