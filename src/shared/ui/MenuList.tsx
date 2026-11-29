import type { ReactNode } from 'react'
import Link from 'next/link'
import { PixelArrowRightIcon } from '@/shared/assets'
import { cn } from '@/shared/lib/cn'

interface MenuLink {
  href: string
  label: string
}

/** 누르는 동안 옅은 회색이 깔린다 (hover 는 마우스 기기에서만) — 줄과 프로필 줄이 같이 쓴다 */
const MENU_PRESSABLE =
  'focus-ring-inset transition-colors hover:bg-neutral-50 active:bg-neutral-100'

/** 토스 설정처럼 글자 한 줄 + 오른쪽 화살표. 링크가 아닌 줄(로그아웃 버튼 등)도 이 모양을 쓴다 */
const MENU_ROW = cn(
  'flex min-h-14 w-full items-center gap-3 px-5 text-left disabled:cursor-not-allowed disabled:opacity-50',
  MENU_PRESSABLE,
)

const MenuRowArrow = () => (
  <PixelArrowRightIcon aria-hidden className="size-3 shrink-0 text-neutral-300" />
)

const MenuLinkRow = ({ href, label }: MenuLink) => (
  <Link href={href} className={MENU_ROW}>
    <span className="min-w-0 flex-1 text-body-lg font-medium text-neutral-850">{label}</span>
    <MenuRowArrow />
  </Link>
)

/**
 * 메뉴 묶음 하나 — 흰 바탕에 여백과 제목으로만 나눈다 (설정·마이홈 관리 탭).
 * 묶음 제목은 포퐁 제목 글꼴(cafe24) 갈색으로 둔다.
 */
const MenuGroup = ({
  title,
  className,
  children,
}: {
  title?: string
  className?: string
  children: ReactNode
}) => (
  <section className={cn('py-2', className)}>
    {title && (
      <h2 className="px-5 pt-3 pb-1 font-cafe24 text-body-md text-primary-600 tab:text-body-lg">
        {title}
      </h2>
    )}
    {children}
  </section>
)

export { MenuGroup, MenuLinkRow, MenuRowArrow, MENU_ROW, MENU_PRESSABLE, type MenuLink }
