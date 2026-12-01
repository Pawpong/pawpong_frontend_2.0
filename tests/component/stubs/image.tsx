import type { ImgHTMLAttributes } from 'react'

// next/image 대신 — 최적화 서버 없이 원본을 그린다
type Props = ImgHTMLAttributes<HTMLImageElement> & {
  fill?: boolean
  priority?: boolean
  preload?: boolean
  unoptimized?: boolean
  placeholder?: string
  blurDataURL?: string
}

const Image = ({
  fill,
  priority,
  preload,
  unoptimized,
  placeholder,
  blurDataURL,
  ...props
}: Props) => (
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  <img
    {...props}
    style={fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%' } : props.style}
  />
)

export default Image
export type ImageProps = Props
