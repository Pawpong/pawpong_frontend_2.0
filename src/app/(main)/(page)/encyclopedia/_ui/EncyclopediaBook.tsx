'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { ArrowBackIcon, ArrowRightIcon } from '@/shared/assets'
import { Button, FilterTab } from '@/shared/ui'
import { ENCYCLOPEDIA_ENTRIES } from '../_content/encyclopedia'
import styles from './EncyclopediaBook.module.css'

const BOOK_STYLES = [
  { id: 'classic', label: '양장 사전' },
  { id: 'traditional', label: '전통 보감' },
  { id: 'notebook', label: '관찰 노트' },
] as const

export const EncyclopediaBook = () => {
  const [pageIndex, setPageIndex] = useState(0)
  const [bookStyle, setBookStyle] = useState<(typeof BOOK_STYLES)[number]['id']>('classic')
  const titleRef = useRef<HTMLHeadingElement>(null)
  const entry = ENCYCLOPEDIA_ENTRIES[pageIndex]

  const turnPage = (index: number) => {
    setPageIndex(index)
    titleRef.current?.focus({ preventScroll: true })
    titleRef.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }

  return (
    <div className={styles.scene}>
      <div className={styles.toolbar}>
        <p className="text-body-sm text-text-secondary">
          멍냥보감 <span className="ml-2 text-primary-600">페이지 시안</span>
        </p>
        <div role="group" aria-label="책 스타일" className="flex flex-wrap gap-2">
          {BOOK_STYLES.map((style) => (
            <FilterTab
              key={style.id}
              selected={bookStyle === style.id}
              onClick={() => setBookStyle(style.id)}
            >
              {style.label}
            </FilterTab>
          ))}
        </div>
      </div>

      <div className={styles.book} data-book-style={bookStyle}>
        <aside className={styles.contents} aria-label="멍냥보감 목차">
          <div className={styles.bookplate}>
            <p className={styles.edition}>포퐁 반려생활 백과사전</p>
            <h1 className={styles.bookTitle}>멍냥보감</h1>
            <p className={styles.subtitle}>
              우리 아이를 알아가는
              <br />
              가장 다정한 한 권.
            </p>
          </div>

          <div className={styles.portraits} aria-hidden="true">
            <Image src="/images/onboarding/animal-dog-v3.png" alt="" width={112} height={112} />
            <Image src="/images/onboarding/animal-cat-v3.png" alt="" width={112} height={112} />
          </div>

          <div className={styles.index}>
            <p className={styles.indexHeading}>
              차례 <span>읽고 싶은 장을 펼쳐보세요</span>
            </p>
            <ol>
              {ENCYCLOPEDIA_ENTRIES.map((item, index) => (
                <li key={item.id} data-current={pageIndex === index}>
                  <Button
                    intent="bare"
                    size="md"
                    width="full"
                    aria-current={pageIndex === index ? 'page' : undefined}
                    aria-controls="encyclopedia-entry"
                    onClick={() => turnPage(index)}
                  >
                    <span className={styles.indexRow}>
                      <span>{item.chapter}</span>
                      <span className={styles.leader} aria-hidden="true" />
                      <span className={styles.pageNumber}>
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </span>
                  </Button>
                </li>
              ))}
            </ol>
          </div>
          <p className={styles.imprint}>포퐁과 함께 펼치는 반려생활</p>
        </aside>

        <article
          id="encyclopedia-entry"
          className={styles.paper}
          aria-labelledby="encyclopedia-entry-title"
        >
          <div className={styles.runningHead}>
            <span>{entry.chapter}</span>
            <span>멍냥보감</span>
          </div>
          <div className={styles.articleHeading}>
            <p className={styles.chapter}>제 {pageIndex + 1} 장</p>
            <h2
              id="encyclopedia-entry-title"
              ref={titleRef}
              tabIndex={-1}
              className={styles.articleTitle}
            >
              {entry.title}
            </h2>
            <p className={styles.description}>{entry.description}</p>
          </div>

          <figure className={styles.illustration}>
            <Image src={entry.image} alt="" width={88} height={88} />
            <figcaption>{entry.caption}</figcaption>
          </figure>

          <div className={styles.prose}>
            {entry.sections.map((section) => (
              <section key={section.title}>
                <h3>{section.title}</h3>
                <p>{section.body}</p>
              </section>
            ))}
          </div>
          <aside className={styles.note}>
            <span>함께 생각해요</span>
            <p>{entry.note}</p>
          </aside>

          <nav className={styles.pagination} aria-label="책 페이지 이동">
            <Button
              intent="bare"
              size="sm"
              disabled={pageIndex === 0}
              onClick={() => turnPage(pageIndex - 1)}
            >
              <ArrowBackIcon className="size-4" /> 이전 장
            </Button>
            <span className={styles.pageNumber} aria-live="polite" aria-atomic="true">
              {pageIndex + 1} / {ENCYCLOPEDIA_ENTRIES.length}
            </span>
            <Button
              intent="bare"
              size="sm"
              disabled={pageIndex === ENCYCLOPEDIA_ENTRIES.length - 1}
              onClick={() => turnPage(pageIndex + 1)}
            >
              다음 장 <ArrowRightIcon className="size-4" />
            </Button>
          </nav>
        </article>
      </div>
      <p className={styles.previewNote}>
        책 모양과 읽는 흐름을 살펴보는 미리보기예요. 본문은 예시로 구성했어요.
      </p>
    </div>
  )
}
