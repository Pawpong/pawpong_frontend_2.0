'use client'

import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { Tabs, TabsList, TabsTrigger } from './Tabs'

interface TabBarItem {
  value: string
  label: ReactNode
  disabled?: boolean
}

interface TabBarProps {
  items: readonly TabBarItem[]
  value: string
  onValueChange: (value: string) => void
  children?: ReactNode
  className?: string
  barClassName?: string
  /** 태블릿 이상 탭 크기 — 기본 61px · 16px, compact 50px · 14px */
  size?: 'responsive' | 'compact'
  barStyle?: CSSProperties
  ariaLabel?: string
}

/**
 * Figma TabBarLayout(976:32388)을 구현한 공통 탭 바.
 *
 * - 탭 크기·표시선 값은 Tabs.tsx 의 underline 변형 한 곳에서 정한다 (size 로 고른다)
 * - 탭 개수와 무관하게 페이지 틀 폭 (좌우 여백은 페이지 틀과 같다)
 * - 하단 구분선과 sticky 같은 페이지 배치는 barClassName으로 제어
 */
type TabBarListProps = Omit<TabBarProps, 'value' | 'onValueChange' | 'children' | 'className'>

/**
 * Tabs 루트에서 분리한 탭 바 본체.
 * 한 Tabs 안에서 가로 바와 세로 메뉴를 해상도별로 갈아끼워야 하는 화면(마이홈 2단)이 있어,
 * 루트 없이 리스트만 렌더할 수 있어야 한다. TabBar 는 이 컴포넌트에 루트만 씌운 것이다.
 */
const TabBarList = ({ items, barClassName, size, barStyle, ariaLabel }: TabBarListProps) => (
  /* 탭과 하단선은 페이지 틀 가장자리까지(frame-bleed) 쓰고, 탭 글자는 본문과 같은 줄에 둔다.
     화면 맨 위에 놓이면 틀 위 여백 자리에 붙는다(data-page-top).
     모바일 116px 표시선은 탭이 4개 이상인 좁은 폰에서 화면 밖까지 나가 페이지가 가로로
     밀리므로, 모양은 그대로 두고 바 밖으로 나간 부분만 자른다(clip은 sticky를 깨지 않음). */
  <div
    data-page-top
    // 탭 바는 바로 아래 내용(검색·목록)과 한 덩어리라 바 밑 여백을 16px 로 둔다 (globals.css data-gap)
    data-gap="snug"
    className={cn('frame-bleed overflow-x-clip border-b border-neutral-300 bg-white', barClassName)}
    style={barStyle}
  >
    {/* 폰·태블릿은 바가 상단바에 바로 붙어 위 여백을 둔다. PC 는 틀 위 여백이 그 자리를 맡아 두지 않는다 */}
    <div className="w-full pt-3 tab:pt-4 lap:pt-0">
      <TabsList variant="underline" aria-label={ariaLabel}>
        {items.map((item) => (
          <TabsTrigger
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            variant="underline"
            size={size}
          >
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </div>
  </div>
)

const TabBar = ({
  items,
  value,
  onValueChange,
  children,
  className,
  ...listProps
}: TabBarProps) => {
  return (
    <Tabs value={value} onValueChange={onValueChange} className={cn('w-full', className)}>
      <TabBarList items={items} {...listProps} />
      {children}
    </Tabs>
  )
}

export { TabBar, TabBarList }
export type { TabBarItem, TabBarProps, TabBarListProps }
