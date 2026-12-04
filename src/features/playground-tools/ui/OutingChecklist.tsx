'use client'

import { PAGE_TITLE } from '@/shared/config'
import { useEffect, useState, useSyncExternalStore, type FormEvent } from 'react'
import Link from 'next/link'
import { Button, buttonVariants } from '@/shared/ui/Button'
import { IconButton } from '@/shared/ui/IconButton'
import { PixelChoiceButton } from '@/shared/ui/PixelChoiceButton'
import { PixelProgressBar } from '@/shared/ui/PixelProgressBar'
import { TicketLink, TicketStrip, ticketStyles } from '@/shared/ui/Ticket'
import {
  PixelCheckIcon,
  PixelArrowRightIcon,
  PixelPencilIcon,
  LocationPinIcon,
  PlusIcon,
  CloseIcon,
  PawPrintIcon,
} from '@/shared/assets'
import {
  OUTING_TEMPLATES,
  MAX_CUSTOM_ITEMS,
  MAX_ITEM_LENGTH,
  checklistItems,
  checklistText,
  normalizeItemLabel,
  createChecklistItemId,
  type ChecklistAction,
  type OutingType,
} from '../model/checklist'
import { createChecklistStore } from '../model/checklistStore'
import { currentToolOwner, useToolOwner } from '../model/useToolOwner'
import { ToolPage } from './ToolPage'
import styles from './Tools.module.css'

const SIDE_TICKETS = [
  {
    href: '/care-map',
    accent: 'green',
    label: 'CARE MAP',
    title: '방문할 곳 확인하기',
    body: '주변 동물병원과 보호시설을 지도에서 살펴보세요. 방문 전 운영 여부도 확인해 주세요.',
    cta: '돌봄 지도 열기',
    Icon: LocationPinIcon,
  },
  {
    href: '/playground/memory-card',
    accent: 'butter',
    label: 'PLAY CARD',
    title: '포토카드 만들기',
    body: '좋아하는 사진을 골라 따뜻한 카드로 남겨보세요.',
    cta: '포토카드 꾸미기',
    Icon: PawPrintIcon,
  },
] as const

// 돌아온 뒤 남길 기록 티켓 라벨. 놀이터 돌봄 도구(WALK NOTE·CLINIC NOTE)와 같은 이름을 쓴다.
const NOTE_LABEL: Record<OutingType, string> = {
  walk: 'WALK NOTE',
  cafe: 'DAILY NOTE',
  travel: 'TRIP NOTE',
  clinic: 'CLINIC NOTE',
}

function Checklist({ owner }: { owner: string }) {
  const [store] = useState(() => {
    let storage: Storage | null = null
    try {
      storage = window.localStorage
    } catch {
      /* private mode */
    }
    return createChecklistStore(storage, owner)
  })
  const { data, saved } = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  )
  const [itemLabel, setItemLabel] = useState('')
  const [message, setMessage] = useState('')
  const [confirm, setConfirm] = useState<'uncheck' | 'clear' | null>(null)
  const template = OUTING_TEMPLATES.find((t) => t.id === data.selected)!
  const items = checklistItems(data, data.selected)
  const checked = data.lists[data.selected].checked
  const allDone = checked.length === items.length
  const percent = items.length === 0 ? 0 : Math.round((checked.length / items.length) * 100)
  const dispatch = (action: ChecklistAction) => {
    if (currentToolOwner() === owner) store.dispatch(action)
  }
  useEffect(() => {
    const reload = (event: StorageEvent) => {
      if (event.key === store.key || event.key === null) store.reload()
    }
    window.addEventListener('storage', reload)
    return () => window.removeEventListener('storage', reload)
  }, [store])
  function addItem(event: FormEvent) {
    event.preventDefault()
    const label = normalizeItemLabel(itemLabel)
    if (!label) {
      setMessage('추가할 준비물을 적어주세요.')
      return
    }
    if (items.some((i) => i.label === label)) {
      setMessage('이미 체크리스트에 있는 항목이에요.')
      return
    }
    if (data.lists[data.selected].custom.length >= MAX_CUSTOM_ITEMS) {
      setMessage('직접 추가하는 준비물은 12개까지 보관할 수 있어요.')
      return
    }
    dispatch({ type: 'add', outing: data.selected, label, id: createChecklistItemId() })
    setItemLabel('')
    setMessage('준비물을 추가했어요.')
  }
  async function copyList() {
    try {
      await navigator.clipboard.writeText(checklistText(data))
      if (currentToolOwner() === owner)
        setMessage('준비 목록을 복사했어요. 함께 가는 사람에게 보내보세요.')
    } catch {
      if (currentToolOwner() === owner)
        setMessage('복사를 허용하지 않는 브라우저예요. 아래 목록을 선택해 복사할 수 있어요.')
    }
  }
  return (
    <div className={styles.toolGrid}>
      <section aria-labelledby="outing-pick" data-accent="green" className={ticketStyles.ticket}>
        <TicketStrip label="CHECK LIST" icon={<PixelCheckIcon aria-hidden className="size-4" />} />
        <div className={styles.panelBody}>
          <h2 id="outing-pick" className={styles.sectionTitle}>
            오늘은 어디로 갈까요?
          </h2>
          <div
            className="grid grid-cols-2 gap-2.5 lap:grid-cols-4"
            role="group"
            aria-label="외출 목적"
          >
            {OUTING_TEMPLATES.map((t) => (
              <PixelChoiceButton
                key={t.id}
                aria-pressed={data.selected === t.id}
                tile
                onClick={() => {
                  dispatch({ type: 'select', outing: t.id })
                  setConfirm(null)
                  setMessage('')
                  setItemLabel('')
                }}
              >
                <LocationPinIcon aria-hidden className="size-5 shrink-0" />
                {t.title}
              </PixelChoiceButton>
            ))}
          </div>
          <div className={styles.listHeading}>
            <div>
              <span className={styles.eyebrow}>우리 아이 외출 체크리스트</span>
              <h2>{template.title}</h2>
              <p>{template.caption}</p>
            </div>
            <strong aria-label={`${items.length}개 중 ${checked.length}개 준비`}>
              {checked.length}
              <span> / {items.length}</span>
            </strong>
          </div>
          <div className={styles.progress}>
            <PixelProgressBar percent={percent} label={`외출 준비 진행률 ${percent}%`} />
          </div>
          <ul className={styles.checklist}>
            {items.map((item) => (
              <li key={item.id} className={checked.includes(item.id) ? styles.checkedRow : ''}>
                <label>
                  <input
                    type="checkbox"
                    checked={checked.includes(item.id)}
                    onChange={() =>
                      dispatch({ type: 'toggle', outing: data.selected, id: item.id })
                    }
                  />
                  <span>{item.label}</span>
                  {item.custom && <small>직접 추가</small>}
                </label>
                {item.custom && (
                  <IconButton
                    size="touch"
                    tone="danger"
                    aria-label={`${item.label} 준비물 삭제`}
                    onClick={() => dispatch({ type: 'remove', outing: data.selected, id: item.id })}
                  >
                    <CloseIcon aria-hidden className="size-4" />
                  </IconButton>
                )}
              </li>
            ))}
          </ul>
          <form onSubmit={addItem} className={styles.addForm}>
            <label htmlFor="outing-new" className="sr-only">
              나만의 준비물
            </label>
            <input
              id="outing-new"
              value={itemLabel}
              onChange={(e) => setItemLabel(e.target.value)}
              maxLength={MAX_ITEM_LENGTH}
              placeholder="우리 아이에게 필요한 준비물"
              autoComplete="off"
            />
            <Button type="submit" intent="secondary">
              <PlusIcon aria-hidden className="size-4" />
              추가
            </Button>
          </form>
          {/* 알림 영역은 늘 두고, 다 챙긴 순간 축하 문구가 통 튀어 들어온다. */}
          <div role="status">
            {allDone && (
              <p className={styles.success}>
                <span aria-hidden className={styles.confetti} />
                <PixelCheckIcon aria-hidden className="size-5" />
                준비 끝! 우리 아이와 좋은 하루 보내세요.
              </p>
            )}
          </div>
          <div className={styles.actions}>
            <Button intent="secondary" onClick={copyList}>
              목록 복사
            </Button>
            <button
              type="button"
              className={styles.textButton}
              onClick={() => setConfirm('uncheck')}
            >
              체크만 비우기
            </button>
          </div>
          {confirm && (
            <div className={styles.confirm} role="group" aria-label="체크리스트 초기화 확인">
              <p>
                {confirm === 'clear'
                  ? '이 계정의 모든 외출 체크리스트와 직접 추가한 항목을 지울까요?'
                  : '이 체크리스트의 체크를 모두 해제할까요? 직접 추가한 항목은 보관돼요.'}
              </p>
              <div className={styles.actions}>
                <Button intent="secondary" size="md" onClick={() => setConfirm(null)}>
                  취소
                </Button>
                <Button
                  size="md"
                  onClick={() => {
                    dispatch(
                      confirm === 'clear'
                        ? { type: 'clear' }
                        : { type: 'uncheck', outing: data.selected },
                    )
                    setConfirm(null)
                    setMessage('체크리스트를비웠어요.')
                  }}
                >
                  비우기
                </Button>
              </div>
            </div>
          )}
          <p className={styles.status} role="status">
            {message}
          </p>
          <details className={styles.plainList}>
            <summary>텍스트 목록 보기</summary>
            <pre>{checklistText(data)}</pre>
          </details>
          <p className={styles.storageNote}>
            {saved
              ? '이 브라우저에 자동 저장돼요. 다른 기기에는 이어지지 않아요.'
              : '브라우저 저장이 차단되어 지금 화면에서만 사용할 수 있어요.'}
            {owner === 'guest' && ' 로그인 전 체크리스트는이 브라우저를 쓰는 사람과 공유돼요.'}
          </p>
          <button type="button" className={styles.textButton} onClick={() => setConfirm('clear')}>
            모든 체크리스트 지우기
          </button>
        </div>
      </section>
      <aside className={styles.sideStack}>
        <section aria-labelledby="outing-note" data-accent="green" className={ticketStyles.ticket}>
          <TicketStrip
            label={NOTE_LABEL[data.selected]}
            icon={<PixelPencilIcon aria-hidden className="size-4" />}
          />
          <div className={styles.noteBody}>
            <span className={styles.eyebrow}>돌아온 뒤에도 함께</span>
            <h2 id="outing-note">
              오늘의 순간을
              <br />
              이야기로 남겨요
            </h2>
            <p>
              어디를 다녀왔는지, 우리 아이가 무엇을 좋아했는지. 작은 기록이 다음 나들이의 힌트가
              돼요.
            </p>
            {/* 버튼 폭은 감싸는 칸이 정한다. */}
            <div>
              <Link href={template.nextUrl} className={buttonVariants({ width: 'full' })}>
                {template.nextLabel}
                <PixelArrowRightIcon aria-hidden className="ml-1.5 size-4" />
              </Link>
            </div>
          </div>
        </section>
        {/* 놀이터 첫 화면의 돌봄 도구·놀이 카드와 같은 티켓으로 다음 행동을 잇는다. */}
        {SIDE_TICKETS.map(({ href, accent, label, title, body, cta, Icon }) => (
          <TicketLink
            key={href}
            href={href}
            label={label}
            icon={<Icon aria-hidden className="size-4" />}
            accent={accent}
            title={title}
            body={body}
            cta={cta}
            size="sm"
          />
        ))}
      </aside>
    </div>
  )
}

export function OutingChecklist() {
  const owner = useToolOwner()
  return (
    <ToolPage title={PAGE_TITLE.outing} description="챙기는 건 가볍게, 함께하는 시간은 더 즐겁게.">
      {owner === null ? (
        <p role="status">체크리스트를열고 있어요.</p>
      ) : (
        <Checklist key={owner} owner={owner} />
      )}
    </ToolPage>
  )
}
