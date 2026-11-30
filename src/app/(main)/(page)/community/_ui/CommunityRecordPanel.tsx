'use client'

import type { Ref } from 'react'
import {
  blankCommunityRecords,
  COMMUNITY_MAX_TOPICS,
  EMPTY_COMMUNITY_EXPERIENCE,
  type CommunityExperience,
} from '@/entities/community'
import type { CommunityRecordKind } from '@/shared/types'
import { Button } from '@/shared/ui'
import { CommunityPlaceSearch } from './CommunityPlaceSearch'
import { ClinicRecordFields, LifeRecordFields, WalkRecordFields } from './CommunityRecordFields'

/** 병원·산책·일상 기록 칸. 사진과 본문을 밀어내지 않게 본문 아래에 둔다. */
export function CommunityRecordPanel({
  ref,
  value,
  onChange,
  kind,
  today,
  disabled,
}: {
  ref?: Ref<HTMLFieldSetElement>
  value?: CommunityExperience | null
  onChange: (value: CommunityExperience) => void
  /** 고르고 있는 카테고리의 기록 — 아직 적은 기록이 없어도 칸을 연다 */
  kind?: CommunityRecordKind
  today: string
  disabled: boolean
}) {
  const current = value ?? EMPTY_COMMUNITY_EXPERIENCE
  const blank = blankCommunityRecords(today)
  const saveRecord = (patch: Partial<CommunityExperience>) => {
    const topic = patch.clinic ? 'clinic' : patch.walk ? 'walk' : patch.life ? 'daily' : undefined
    onChange({
      ...current,
      ...patch,
      topics:
        topic && !current.topics.includes(topic) && current.topics.length < COMMUNITY_MAX_TOPICS
          ? [...current.topics, topic]
          : current.topics,
    })
  }
  const removeRecord = (key: CommunityRecordKind) => {
    const next = { ...current }
    delete next[key]
    onChange(next)
  }
  if (!kind && !current.clinic && !current.walk && !current.life) return null
  return (
    <fieldset ref={ref} disabled={disabled} className="min-w-0 space-y-3">
      <legend className="sr-only">기록</legend>
      <p className="text-body-sm text-neutral-700">
        카테고리에 맞는 기록을 함께 남길 수 있어요. 입력하지 않으면 기록 없이 게시돼요.
      </p>
      {(kind === 'clinic' || current.clinic) && (
        <div className="space-y-2">
          <ClinicRecordFields
            value={current.clinic ?? blank.clinic}
            onChange={(clinic) => saveRecord({ clinic })}
            search={
              <CommunityPlaceSearch
                label="병원 이름 찾아 채우기"
                disabled={disabled}
                onPick={(place) =>
                  saveRecord({
                    clinic: {
                      ...(current.clinic ?? blank.clinic),
                      clinicName: place.name.slice(0, 80),
                    },
                  })
                }
              />
            }
          />
          {current.clinic && (
            <Button intent="ghost" size="inline" onClick={() => removeRecord('clinic')}>
              병원 기록 지우기
            </Button>
          )}
        </div>
      )}
      {(kind === 'walk' || current.walk) && (
        <div className="space-y-2">
          <WalkRecordFields
            value={current.walk ?? blank.walk}
            onChange={(walk) => saveRecord({ walk })}
          />
          {current.walk && (
            <Button intent="ghost" size="inline" onClick={() => removeRecord('walk')}>
              산책 기록 지우기
            </Button>
          )}
        </div>
      )}
      {(kind === 'life' || current.life) && (
        <div className="space-y-2">
          <LifeRecordFields
            value={current.life ?? blank.life}
            onChange={(life) => saveRecord({ life })}
          />
          {current.life && (
            <Button intent="ghost" size="inline" onClick={() => removeRecord('life')}>
              일상 기록 지우기
            </Button>
          )}
        </div>
      )}
    </fieldset>
  )
}
