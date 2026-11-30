import type { AnchorHTMLAttributes } from 'react'

// next/link 대신 — 누르면 이동하지 않는 보통 링크
type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href: string | { pathname?: string }
  prefetch?: boolean
  replace?: boolean
  scroll?: boolean
}

const Link = ({ href, prefetch, replace, scroll, ...props }: Props) => (
  <a {...props} href={typeof href === 'string' ? href : (href.pathname ?? '')} />
)

export default Link
