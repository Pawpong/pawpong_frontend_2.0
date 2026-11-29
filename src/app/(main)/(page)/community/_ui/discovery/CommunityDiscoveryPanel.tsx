'use client'

import { useId, useState } from 'react'
import { COMMUNITY_MAX_TAGS, toCommunityTag } from '@/entities/community'
import type { CommunityDiscoveryFilters } from '@/shared/types'
import { Button, FilterChipRow, FilterPanel, FilterRow, Input } from '@/shared/ui'
import { MEDIA_LABELS, PERIOD_LABELS } from './constants'
import { keepCategory } from './categories'

const toOptions = <T extends string>(labels: Record<T, string>) =>
  (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }))

const MEDIA_OPTIONS = toOptions(MEDIA_LABELS)
const PERIOD_OPTIONS = toOptions(PERIOD_LABELS)

/**
 * 세부 조건 펼침 칸 — 카테고리·말머리(무슨 이야기)는 목록 위에서 고르고,
 * 여기서는 그 안을 태그·담긴 자료·올린 시기(어떤 글)로 좁힌다.
 * 탐색 필터처럼 고르는 즉시 목록에 걸리고, 아래 버튼은 칸을 닫는다.
 */
export function CommunityDiscoveryPanel({
  id,
  value,
  onChange,
  onClose,
}: {
  id: string
  value: CommunityDiscoveryFilters
  onChange: (value: CommunityDiscoveryFilters) => void
  onClose: () => void
}) {
  const inputId = useId()
  const [tag, setTag] = useState('')
  const [error, setError] = useState('')
  const patch = (next: Partial<CommunityDiscoveryFilters>) => onChange({ ...value, ...next })
  const withPendingTag = (): CommunityDiscoveryFilters | null => {
    if (!tag.trim()) return value
    const normalized = toCommunityTag(tag)
    if (!normalized) {
      setError('태그는 한글·영문·숫자로 20자까지 입력해 주세요.')
      return null
    }
    if (value.tags?.includes(normalized)) return value
    if ((value.tags?.length ?? 0) >= COMMUNITY_MAX_TAGS) {
      setError(`태그는 ${COMMUNITY_MAX_TAGS}개까지 고를 수 있어요.`)
      return null
    }
    return { ...value, tags: [...(value.tags ?? []), normalized] }
  }
  // [refactored] 입력칸 비우기 — 초기화·태그 추가가 같이 쓴다
  const clearTag = () => {
    setTag('')
    setError('')
  }
  // 입력 중인 태그를 걸고 입력칸을 비운다. 걸 수 없으면 안내만 남기고 false
  const commitTag = () => {
    const next = withPendingTag()
    if (!next) return false
    if (next !== value) onChange(next)
    clearTag() // [refactored]
    return true
  }

  return (
    <FilterPanel
      id={id}
      onReset={() => {
        onChange(keepCategory(value))
        clearTag() // [refactored]
      }}
      applyLabel="이 조건으로 보기"
      onApply={() => {
        if (commitTag()) onClose()
      }}
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          commitTag()
        }}
      >
        {/* [refactored] 이름 칸은 칩 줄과 같은 공통 줄(FilterRow)이 맡는다 */}
        <FilterRow label="태그" htmlFor={inputId}>
          <div className="flex gap-2">
            <Input
              id={inputId}
              value={tag}
              maxLength={21}
              autoComplete="off"
              enterKeyHint="done"
              state={error ? 'error' : 'default'}
              aria-invalid={!!error}
              aria-describedby={`${inputId}-hint`}
              placeholder="예: 노령견 (한 번에 하나씩)"
              onChange={(event) => {
                setTag(event.target.value)
                setError('')
              }}
            />
            {/* 입력칸(h-10)과 같은 높이 */}
            <Button type="submit" intent="secondary" size="md" disabled={!tag.trim()}>
              추가
            </Button>
          </div>
          <p id={`${inputId}-hint`} className="mt-1.5 text-xs text-neutral-700">
            입력한 태그가 모두 달린 글을 찾아요.
          </p>
          {error && (
            <p role="alert" className="mt-1.5 text-xs text-error-500">
              {error}
            </p>
          )}
        </FilterRow>
      </form>
      <FilterChipRow
        label="담긴 자료"
        options={MEDIA_OPTIONS}
        value={value.media}
        onSelect={(media) => patch({ media: value.media === media ? undefined : media })}
      />
      <FilterChipRow
        label="올린 시기"
        options={PERIOD_OPTIONS}
        value={value.period}
        onSelect={(period) => patch({ period: value.period === period ? undefined : period })}
      />
      <p className="text-xs leading-relaxed text-neutral-700">
        서로 다른 조건은 함께 적용돼요. 진료 경험은 병원 평가나 의료 인증이 아니에요.
      </p>
    </FilterPanel>
  )
}
