import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

interface SideNavItem {
  key: string
  label: string
  /** 이름 앞 그림 (도트 아이콘·동물 얼굴). 없으면 이름만 */
  icon?: ReactNode
  selected: boolean
  onSelect: () => void
}

/** 사이드바 묶음 위 작은 제목 — 목록이 아닌 묶음(스위치 등)도 같은 제목을 쓴다 */
const SideNavTitle = ({ children }: { children: ReactNode }) => (
  <p aria-hidden className="mb-2 px-4 text-xs font-semibold text-neutral-700">
    {children}
  </p>
)

/**
 * PC 사이드바 목록 — 그림 + 이름 한 줄씩, 고른 줄은 옅은 면으로 표시한다 (커뮤니티·탐색 공통).
 * 페이지 이동이 아니라 목록 조건을 고르는 버튼 묶음이라 nav 가 아닌 group 으로 읽힌다.
 */
const SideNav = ({
  label,
  title,
  items,
}: {
  /** 화면 낭독기 이름 */
  label: string
  /** 목록 위에 보이는 작은 제목 */
  title?: ReactNode
  items: readonly SideNavItem[]
}) => (
  <div>
    {title && <SideNavTitle>{title}</SideNavTitle>}
    <div role="group" aria-label={label} className="flex flex-col gap-0.5">
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          aria-pressed={item.selected}
          onClick={item.onSelect}
          className={cn(
            'flex min-h-10 items-center gap-2.5 rounded-xl px-4 text-left text-body-md focus-ring transition-colors',
            item.selected
              ? 'bg-neutral-100 font-semibold text-neutral-850'
              : 'font-medium text-neutral-700 hover:bg-neutral-50 hover:text-neutral-850',
          )}
        >
          {item.icon}
          {item.label}
        </button>
      ))}
    </div>
  </div>
)

export { SideNav, SideNavTitle, type SideNavItem }
