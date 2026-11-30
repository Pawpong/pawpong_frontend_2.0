import type { ButtonHTMLAttributes } from 'react'
import { CameraIcon } from '@/shared/assets'
import { tv } from '@/shared/lib/tv'

// 사진 추가 칸 — 모양은 하나고 크기만 자리에 따라 고른다.
const photoAddTileStyles = tv({
  base: 'flex shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 text-body-sm text-neutral-700 focus-ring transition-colors hover:bg-secondary-50 disabled:opacity-50',
  variants: {
    size: {
      /** 80px — 커뮤니티 글쓰기 */
      sm: 'size-20',
      /** 100px, 넓은 화면 180px — 사진을 확인하며 올리는 분양글 */
      lg: 'size-25 pc:size-45',
      /** 격자 칸을 채우는 정사각 — 프로필 대표사진 */
      fill: 'aspect-square w-full',
    },
  },
})

type PhotoAddTileProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'className' | 'style' | 'type' | 'children'
> & {
  'aria-label': string
  size: 'sm' | 'lg' | 'fill'
  /** 아이콘 아래 개수 (예: 2/10) */
  counter?: string
}

const PhotoAddTile = ({ size, counter, ...props }: PhotoAddTileProps) => (
  <button {...props} type="button" className={photoAddTileStyles({ size })}>
    <CameraIcon aria-hidden className="size-6" />
    {counter && <span>{counter}</span>}
  </button>
)

export { PhotoAddTile }
