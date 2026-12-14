import type { ComponentProps } from 'react'
import { tv, type VariantProps } from '@/shared/lib/tv'

// 옆으로 밀어 보는 카드 줄 — 카드마다 멈추고(snap) 다음 카드가 살짝 보인다.
// 카드 폭은 줄마다 달라 각 칸(li)이 정하고, 줄어들지 않기·멈춤 위치는 여기서 모든 칸에 건다.
const cardRailStyles = tv({
  base: 'flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain *:shrink-0 *:snap-start',
  variants: {
    scroll: {
      /** 모든 폭에서 옆으로 민다 — 얇은 스크롤바로 더 있다는 걸 보여준다 (놀이터) */
      always: 'pb-3 [scrollbar-width:thin] tab:gap-4',
      /** 폰만 옆으로 밀고 태블릿부터 세 칸 격자 (분양 희망 글) */
      mobile: '[scrollbar-width:none] tab:grid tab:grid-cols-3 tab:gap-4 tab:overflow-visible',
    },
  },
  defaultVariants: { scroll: 'always' },
})

type CardRailProps = Omit<ComponentProps<'ul'>, 'className' | 'style'> &
  VariantProps<typeof cardRailStyles> & {
    className?: never
    style?: never
  }

const CardRail = ({ scroll, ...props }: CardRailProps) => (
  <ul {...props} className={cardRailStyles({ scroll })} />
)

export { CardRail }
export type { CardRailProps }
