import type { ReactNode } from 'react'
import { PawPrintIcon } from '@/shared/assets'
import { tv, type VariantProps } from '@/shared/lib/tv'

interface FullPageMessageProps {
  title: string
  description: ReactNode
  badge?: string
  actions?: ReactNode
  /**
   * page: 페이지 전체를 대신한다(404·전역 오류) — 자체 <main>, 화면 높이.
   * embedded: (main) 레이아웃 본문 안 — 레이아웃이 이미 <main> 을 가져 <div> 로, 헤더를 뺀 본문 높이를 채운다.
   */
  layout?: VariantProps<typeof fullPageMessage>['layout']
  className?: string
}

const fullPageMessage = tv({
  base: 'flex w-full items-center justify-center bg-white page-gutter-x py-12',
  variants: { layout: { page: 'min-h-dvh', embedded: 'flex-1' } },
  defaultVariants: { layout: 'page' },
})

/** 404·전역 오류처럼 페이지 전체를 대신하는 브랜드 피드백 화면. */
const FullPageMessage = ({
  title,
  description,
  badge,
  actions,
  layout = 'page',
  className,
}: FullPageMessageProps) => {
  const Root = layout === 'embedded' ? 'div' : 'main'
  return (
    <Root className={fullPageMessage({ layout, className })}>
      <section className="flex w-full max-w-md flex-col items-center rounded-2xl border border-neutral-150 bg-white px-5 py-10 text-center shadow-[0_7px_7px_rgba(55,55,55,0.06)] tab:px-8 tab:py-12">
        <span className="flex size-16 items-center justify-center rounded-full bg-point-100 text-primary-500">
          <PawPrintIcon className="size-9" aria-hidden />
        </span>
        {badge && (
          <p className="mt-5 text-xs font-semibold tracking-[0.08em] text-primary-600 uppercase">
            {badge}
          </p>
        )}
        <h1 className="mt-2 font-cafe24 text-xl leading-[1.5] text-neutral-850 tab:text-2xl">
          {title}
        </h1>
        <div className="mt-3 text-sm leading-[1.6] font-medium text-neutral-700 tab:text-base">
          {description}
        </div>
        {actions && <div className="mt-7 flex w-full flex-col gap-2.5 tab:flex-row">{actions}</div>}
      </section>
    </Root>
  )
}

export { FullPageMessage }
export type { FullPageMessageProps }
