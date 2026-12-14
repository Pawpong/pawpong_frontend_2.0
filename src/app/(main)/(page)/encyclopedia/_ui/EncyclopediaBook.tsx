'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Image from 'next/image'
import { ArrowBackIcon, ArrowRightIcon } from '@/shared/assets'
import { Button, Input } from '@/shared/ui'
import { ENCYCLOPEDIA_ENTRIES, normalizeBreedSearch } from '../_content/encyclopedia'
import styles from './EncyclopediaBook.module.css'

interface PageTurn {
  kind: 'opening' | 'pages'
  direction: 'forward' | 'backward'
  leaves: number
  fromLabel: string
}

const SPECIES = [
  { id: 'dog', label: '견종', image: '/images/onboarding/animal-dog-v3.png' },
  { id: 'cat', label: '묘종', image: '/images/onboarding/animal-cat-v3.png' },
] as const

export const EncyclopediaBook = () => {
  const [opened, setOpened] = useState(false)
  const [pageIndex, setPageIndex] = useState(0)
  const [query, setQuery] = useState('')
  const [turn, setTurn] = useState<PageTurn | null>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const coverRef = useRef<HTMLDivElement>(null)
  const hasOpened = useRef(false)
  const entry = ENCYCLOPEDIA_ENTRIES[pageIndex - 1]
  const search = normalizeBreedSearch(query)
  const results = ENCYCLOPEDIA_ENTRIES.map((item, index) => ({ ...item, page: index + 1 })).filter(
    (item) => normalizeBreedSearch(`${item.name}${item.englishName}`).includes(search),
  )

  useEffect(() => {
    if (!turn) return
    const timer = window.setTimeout(
      () => setTurn(null),
      turn.kind === 'opening' ? 850 : 620 + (turn.leaves - 1) * 90,
    )
    return () => window.clearTimeout(timer)
  }, [turn])

  useEffect(() => {
    if (opened && !turn) {
      titleRef.current?.focus({ preventScroll: true })
      titleRef.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    }
    if (!opened && hasOpened.current)
      coverRef.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [opened, pageIndex, turn])

  const goToPage = (nextPage: number) => {
    if (turn || (opened && nextPage === pageIndex)) return
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTurn({
        kind: opened ? 'pages' : 'opening',
        direction: nextPage >= pageIndex ? 'forward' : 'backward',
        leaves: Math.min(5, Math.max(1, Math.abs(nextPage - pageIndex))),
        fromLabel: entry?.name ?? '견종 · 묘종 찾아보기',
      })
    }
    hasOpened.current = true
    setOpened(true)
    setPageIndex(nextPage)
  }

  const closeBook = () => {
    setOpened(false)
    setPageIndex(0)
    setQuery('')
  }

  return (
    <div className={styles.scene}>
      <h1 className="sr-only">멍냥보감</h1>
      <div className={styles.desk} data-open={opened} data-opening={turn?.kind === 'opening'}>
        <div
          ref={coverRef}
          className={styles.closedBook}
          hidden={opened && turn?.kind !== 'opening'}
        >
          <Button
            intent="bare"
            size="inline"
            width="full"
            aria-label="멍냥보감 펼치기"
            aria-expanded={opened}
            disabled={!!turn}
            onClick={() => goToPage(0)}
          >
            <Image
              src="/images/encyclopedia/cover.png"
              alt="갈색 픽셀 책 표지에 강아지와 고양이가 그려진 멍냥보감"
              width={1254}
              height={1254}
              priority
              className={styles.coverImage}
            />
          </Button>
          <p className={styles.coverHint}>표지를 눌러 첫 장을 펼쳐보세요</p>
        </div>

        {opened && (
          <div className={styles.openBook} data-opening={turn?.kind === 'opening'}>
            <div className={styles.spread} aria-busy={!!turn} data-direction={turn?.direction}>
              <div className={styles.paperContent} inert={!!turn}>
                <div className={styles.runningHead}>
                  <span>포퐁 반려동물 백과사전</span>
                  <Button intent="bare" size="xs" onClick={closeBook}>
                    책 덮기
                  </Button>
                </div>

                {pageIndex === 0 ? (
                  <>
                    <header className={styles.indexHeader}>
                      <h2 ref={titleRef} tabIndex={-1}>
                        견종 · 묘종 찾아보기
                      </h2>
                      <p>궁금한 이름을 찾으면, 그 페이지로 펼쳐드려요.</p>
                      <form
                        role="search"
                        onSubmit={(event) => {
                          event.preventDefault()
                          if (results[0]) goToPage(results[0].page)
                        }}
                      >
                        <Input
                          type="search"
                          aria-label="견종·묘종 검색"
                          placeholder="어떤 아이가 궁금한가요?"
                          value={query}
                          onChange={(event) => setQuery(event.target.value)}
                        />
                        <Button type="submit" intent="bare" size="sm" disabled={!results.length}>
                          찾기
                        </Button>
                      </form>
                    </header>

                    <nav className={styles.contents} aria-label="견종·묘종 목차">
                      {SPECIES.map((species) => (
                        <section key={species.id} className={styles.indexPage}>
                          <div className={styles.speciesHeading}>
                            <Image src={species.image} alt="" width={64} height={64} />
                            <h3>{species.label} 목차</h3>
                          </div>
                          <ol>
                            {results
                              .filter((item) => item.species === species.id)
                              .map((item) => (
                                <li key={item.id}>
                                  <Button
                                    intent="bare"
                                    size="md"
                                    width="full"
                                    onClick={() => goToPage(item.page)}
                                  >
                                    <span className={styles.indexRow}>
                                      <span>{item.name}</span>
                                      <span className={styles.leader} aria-hidden="true" />
                                      <span className={styles.folio}>
                                        {String(item.page * 2 + 1).padStart(2, '0')}
                                      </span>
                                    </span>
                                  </Button>
                                </li>
                              ))}
                          </ol>
                        </section>
                      ))}
                    </nav>
                    <p role="status" className={styles.searchStatus}>
                      {search
                        ? results.length
                          ? `${results.length}개의 이름을 찾았어요`
                          : '찾는 이름이 없어요. 다른 이름으로 검색해보세요.'
                        : '이름을 누르면 해당 장으로 넘어가요'}
                    </p>
                  </>
                ) : (
                  <article className={styles.entry} aria-labelledby="breed-title">
                    <header className={styles.entryIntro}>
                      <p className={styles.chapter}>
                        {entry.species === 'dog' ? '견종' : '묘종'} 사전 ·{' '}
                        {String(pageIndex).padStart(2, '0')}
                      </p>
                      <h2 id="breed-title" ref={titleRef} tabIndex={-1}>
                        {entry.name}
                      </h2>
                      <p className={styles.englishName}>{entry.englishName}</p>
                      <figure className={styles.portrait}>
                        <Image
                          src={`/images/onboarding/animal-${entry.species}-v3.png`}
                          alt=""
                          width={200}
                          height={200}
                        />
                        <figcaption>품종별 이미지 준비 중</figcaption>
                      </figure>
                      <p className={styles.introduction}>
                        {entry.introduction ??
                          '이 아이의 이야기를 담을 페이지예요. 품종 소개와 사진이 이곳에 들어가요.'}
                      </p>
                    </header>
                    <div className={styles.entryBody}>
                      <p className={styles.manuscript}>한 장씩 알아가는 우리 아이</p>
                      {(
                        entry.sections ?? [
                          {
                            title: '어떤 아이인가요?',
                            body: '품종의 배경과 특징을 소개하는 원고가 들어갈 자리예요.',
                          },
                          {
                            title: '함께 지내는 하루',
                            body: '성격과 생활 습관, 함께 알아두면 좋은 이야기를 담아요.',
                          },
                          {
                            title: '만나기 전에 알아두기',
                            body: '가족이 되기 전 살펴볼 내용을 담아요. 현재는 책의 움직임을 확인하는 시안이에요.',
                          },
                        ]
                      ).map((section) => (
                        <section key={section.title}>
                          <h3>{section.title}</h3>
                          <p>{section.body}</p>
                        </section>
                      ))}
                    </div>
                  </article>
                )}

                <nav className={styles.pagination} aria-label="책 페이지 이동">
                  <Button
                    intent="bare"
                    size="xs"
                    disabled={pageIndex === 0}
                    onClick={() => goToPage(pageIndex - 1)}
                  >
                    <ArrowBackIcon className="size-4" />
                    이전 장
                  </Button>
                  {pageIndex === 0 ? (
                    <span className={styles.folio}>01 — 02</span>
                  ) : (
                    <Button intent="bare" size="xs" onClick={() => goToPage(0)}>
                      목차로
                    </Button>
                  )}
                  <Button
                    intent="bare"
                    size="xs"
                    disabled={pageIndex === ENCYCLOPEDIA_ENTRIES.length}
                    onClick={() => goToPage(pageIndex + 1)}
                  >
                    다음 장<ArrowRightIcon className="size-4" />
                  </Button>
                </nav>
                {pageIndex > 0 && (
                  <p className={styles.pageNumbers}>
                    {String(pageIndex * 2 + 1).padStart(2, '0')}
                    <span>{String(pageIndex * 2 + 2).padStart(2, '0')}</span>
                  </p>
                )}
              </div>

              {turn?.kind === 'pages' && (
                <div className={styles.flipStack} aria-hidden="true">
                  {Array.from({ length: turn.leaves }, (_, index) => (
                    <div
                      key={index}
                      className={styles.leaf}
                      style={{ '--leaf': index, zIndex: turn.leaves - index } as CSSProperties}
                    >
                      <div className={styles.leafFront}>
                        <span>멍냥보감</span>
                        <strong>{turn.fromLabel}</strong>
                        <div className={styles.inkLines} />
                      </div>
                      <div className={styles.leafBack}>
                        <span>멍냥보감</span>
                        <div className={styles.inkLines} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      <p className={styles.previewNote} aria-live="polite">
        {turn
          ? '책장을 넘기고 있어요'
          : opened
            ? '목차와 본문은 탐색을 위한 시안이에요.'
            : '궁금했던 아이들의 이야기를 한 권에.'}
      </p>
    </div>
  )
}
