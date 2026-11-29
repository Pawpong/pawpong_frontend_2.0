'use client'

import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { PageShell } from './PageShell'
import { Button } from './Button'

interface FooterCtaAction {
  /** 화면 폭마다 다른 문구가 필요하면 span 묶음을 넘긴다 */
  label: ReactNode
  onClick?: () => void
  /** 폼 안에서 제출 버튼으로 쓸 때 'submit' (입양 신청서) */
  type?: 'button' | 'submit'
  disabled?: boolean
}

interface FooterCtaBarProps {
  /** 좌측 슬롯 (예: 공개범위 드롭다운) — tab+ 에서만 노출 */
  leftSlot?: ReactNode
  /** 보조 버튼 (그만두기 / 임시저장 등) — 없으면 주 버튼만 노출 */
  secondary?: FooterCtaAction
  /** 주 버튼 (프로필 적용 / 업로드 등) */
  primary: FooterCtaAction
  /** 바 위에 겹쳐 띄우는 요소 (예: 완료·실패 토스트) — 위치(바 높이 위)는 바가 잡는다 */
  children?: ReactNode
  /** 바 배경 등 — 페이지 배경이 흰색이 아닌 화면에서 톤을 맞출 때 쓴다 */
  className?: string
}

/**
 * 화면 하단 고정 CTA 바 (Figma 1054-36832 / 모바일 1056-47239).
 * - 바: 높이 94(tab+), 좌우 폭·여백은 페이지 틀(PageShell)과 같다
 * - 버튼: 모바일 h-48 풀 너비(보조·주 반반), tab+ h-40 · 170 · gap 20 (그룹 360)
 */
const FooterCtaBar = ({ leftSlot, secondary, primary, children, className }: FooterCtaBarProps) => (
  <div className={cn('fixed inset-x-0 bottom-0 z-sticky bg-white', className)}>
    {children && (
      <PageShell className="absolute inset-x-0 bottom-20 tab:bottom-[5.875rem]">
        {children}
      </PageShell>
    )}

    <PageShell className="flex items-center py-4 tab:h-[5.875rem] tab:justify-between tab:py-0">
      {/* 좌측 슬롯 자리는 비어 있어도 유지해 버튼 그룹이 우측에 붙게 한다 */}
      <div className="hidden tab:block">{leftSlot}</div>

      {/* 그룹 폭 360은 [보조+주] 2개 기준(170+20+170). 주 버튼만 있을 땐 남는 190만큼
          왼쪽으로 뜨므로 오른쪽으로 붙인다 (2개일 땐 딱 맞아 영향 없음) */}
      <div className="flex w-full gap-2.5 tab:w-[22.5rem] tab:justify-end tab:gap-5">
        {/* 보조·주 버튼은 반반(flex-1). 주 버튼 혼자면 전체 폭 */}
        {secondary && (
          <div className="flex-1 tab:max-w-[10.625rem]">
            <Button
              intent="secondary"
              type={secondary.type}
              onClick={secondary.onClick}
              disabled={secondary.disabled}
              width="full"
            >
              {secondary.label}
            </Button>
          </div>
        )}
        <div className="flex-1 tab:max-w-[10.625rem]">
          <Button
            type={primary.type}
            onClick={primary.onClick}
            disabled={primary.disabled}
            width="full"
          >
            {primary.label}
          </Button>
        </div>
      </div>
    </PageShell>
  </div>
)

export { FooterCtaBar, type FooterCtaAction }
