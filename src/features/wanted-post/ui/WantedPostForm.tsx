'use client'

import { useId, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  toWantedPostLabels,
  WANTED_POST_EXPERIENCES,
  WANTED_POST_GENDERS,
  WANTED_POST_PET_TYPES,
  WANTED_POST_REGIONS,
  WANTED_POST_TIMINGS,
} from '@/entities/wanted-post'
import { normalizeApiError } from '@/shared/api'
import { ChevronDownIcon, GenderIcon, PawPrintIcon } from '@/shared/assets'
import { ANIMAL_FACE_IMAGE } from '@/shared/config'
import { cn } from '@/shared/lib/cn'
import { useExitGuard } from '@/shared/lib/useExitGuard'
import { useToast } from '@/shared/lib/useToast'
import type { WantedPost, WantedPostRequest } from '@/shared/types'
import {
  Button,
  Chip,
  Dropdown,
  ExitConfirmModal,
  FilterTab,
  Input,
  InputField,
  KeywordTextField,
  NavigationBar,
  TextareaField,
  TextLabel,
} from '@/shared/ui'
import { useCreateWantedPost, useUpdateWantedPost } from '../api/wanted-post.mutations'

const TITLE_MAX = 40
const INTRO_MAX = 500
const BREED_MAX = 10

// 고르는 칸은 빈 값으로 시작해, 안 고른 채 올라가는 일이 없게 한다
type Draft = { [Key in keyof WantedPostRequest]: WantedPostRequest[Key] | '' } & {
  breeds: string[]
  title: string
  intro: string
}

const EMPTY: Draft = {
  title: '',
  petType: '',
  breeds: [],
  gender: 'any',
  timing: '',
  regionGroup: '',
  experience: '',
  intro: '',
}

const toDraft = (post: WantedPost): Draft => ({
  title: post.title,
  petType: post.petType,
  breeds: post.breeds,
  gender: post.gender,
  timing: post.timing,
  regionGroup: post.regionGroup,
  experience: post.experience,
  intro: post.intro,
})

const toRequest = ({
  title,
  petType,
  gender,
  timing,
  regionGroup,
  experience,
  breeds,
  intro,
}: Draft): WantedPostRequest | null =>
  title.trim() && petType && gender && timing && regionGroup && experience
    ? {
        title: title.trim(),
        petType,
        gender,
        timing,
        regionGroup,
        experience,
        breeds,
        intro: intro.trim(),
      }
    : null

const CONDITIONS = [
  { key: 'timing', label: '희망 시기', placeholder: '시기 선택', options: WANTED_POST_TIMINGS },
  { key: 'regionGroup', label: '지역', placeholder: '지역 선택', options: WANTED_POST_REGIONS },
  {
    key: 'experience',
    label: '반려 경험',
    placeholder: '경험 선택',
    options: WANTED_POST_EXPERIENCES,
  },
] as const

const CHIP_FIELDS = [
  {
    key: 'petType',
    label: '찾는 동물',
    options: WANTED_POST_PET_TYPES.map((option) => ({
      ...option,
      image: ANIMAL_FACE_IMAGE[option.value === 'reptile' ? 'lizard' : option.value],
    })),
    required: true,
  },
  { key: 'gender', label: '성별', options: WANTED_POST_GENDERS, required: false },
] as const

/** 분양 희망 글 작성·수정 폼. post 가 있으면 수정이다 */
export const WantedPostForm = ({ post }: { post?: WantedPost }) => {
  const router = useRouter()
  const toast = useToast()
  const create = useCreateWantedPost()
  const update = useUpdateWantedPost(post?.id ?? '')
  const isPending = create.isPending || update.isPending

  const [initial] = useState<Draft>(() => (post ? toDraft(post) : EMPTY))
  const [draft, setDraft] = useState(initial)
  const request = toRequest(draft)
  const [conditionsOpen, setConditionsOpen] = useState(true)
  const conditionsId = useId()
  const labels = request && toWantedPostLabels(request)
  const { showGuard, requestExit, confirmExit, cancelExit, completeExit } = useExitGuard({
    hasChanges: JSON.stringify(draft) !== JSON.stringify(initial),
  })

  const set = (patch: Partial<Draft>) => setDraft((prev) => ({ ...prev, ...patch }))
  const leave = () => router.replace(post ? `/wanted/${post.id}` : '/explore?type=wanted')

  const handleSubmit = async () => {
    if (!request || isPending) return
    try {
      const id = post?.id ?? (await create.mutateAsync(request)).wantedPostId
      if (post) await update.mutateAsync(request)
      completeExit(() => router.replace(`/wanted/${id}`))
    } catch (error) {
      toast.error(normalizeApiError(error, '저장하지 못했어요.').message)
    }
  }

  return (
    // 폭은 분양글 쓰기 본문과 같은 1056 — 머리·본문·아래 고정 줄이 같은 칸
    <div className="mx-auto flex w-full max-w-264 flex-1 flex-col text-neutral-850">
      <NavigationBar
        title={post ? '분양 희망 글 수정' : '분양 희망 글 쓰기'}
        gap="tight"
        icon="close"
        onBack={() => requestExit() && completeExit(leave)}
      />

      <div className="mb-6 space-y-5">
        <div className="border-b border-neutral-150 pb-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Chip
              size="responsive"
              selected={conditionsOpen}
              aria-expanded={conditionsOpen}
              aria-controls={conditionsId}
              onClick={() => setConditionsOpen(!conditionsOpen)}
            >
              <PawPrintIcon aria-hidden className="size-3.5" />
              {request ? '희망 조건 수정' : '희망 조건 선택 · 필수'}
              <ChevronDownIcon
                aria-hidden
                className={cn('size-4', conditionsOpen && 'rotate-180')}
              />
            </Chip>
            {!conditionsOpen && labels && (
              <span className="text-body-sm text-neutral-700">
                {labels.petType} · {labels.region}
              </span>
            )}
          </div>

          <div id={conditionsId} hidden={!conditionsOpen} className="mt-4 space-y-4">
            <div className="grid gap-4 tab:grid-cols-2">
              {CHIP_FIELDS.map(({ key, label, options, required }) => (
                <InputField key={key} label={label} required={required} className="min-w-0 gap-1">
                  <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
                    {options.map((option) => (
                      <FilterTab
                        key={option.value}
                        selected={draft[key] === option.value}
                        onClick={() => set({ [key]: option.value })}
                      >
                        {'image' in option && (
                          <Image
                            src={option.image}
                            alt=""
                            width={32}
                            height={32}
                            className="size-5 shrink-0 object-contain"
                          />
                        )}
                        {option.value === 'male' || option.value === 'female' ? (
                          <>
                            <GenderIcon gender={option.value} className="size-5" />
                            <span className="sr-only">{option.label}</span>
                          </>
                        ) : (
                          option.label
                        )}
                      </FilterTab>
                    ))}
                  </div>
                </InputField>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 tab:grid-cols-3">
              {CONDITIONS.map(({ key, label, placeholder, options }) => (
                <InputField
                  key={key}
                  label={label}
                  required
                  className="min-w-0 gap-1 last:col-span-2 tab:last:col-span-1"
                >
                  <Dropdown
                    ariaLabel={label}
                    placeholder={placeholder}
                    options={options}
                    value={draft[key]}
                    onValueChange={(value) => set({ [key]: value })}
                  />
                </InputField>
              ))}
            </div>
            <label className="flex flex-col gap-1">
              <TextLabel size="14" requirement="선택">
                품종
              </TextLabel>
              <KeywordTextField
                value={draft.breeds}
                onChange={(breeds) => set({ breeds })}
                maxSelected={BREED_MAX}
                placeholder="예: 말티즈, 푸들"
              />
            </label>
          </div>
        </div>

        <div className="border-b border-neutral-150">
          <Input
            variant="composer"
            aria-label="제목"
            aria-required
            aria-describedby={`${conditionsId}-privacy`}
            value={draft.title}
            onChange={(event) => set({ title: event.target.value })}
            placeholder="제목을 적어 주세요."
            maxLength={TITLE_MAX}
          />
        </div>
        <TextareaField
          aria-label="하고 싶은 말"
          aria-describedby={`${conditionsId}-privacy`}
          value={draft.intro}
          onChange={(event) => set({ intro: event.target.value })}
          placeholder="어떤 아이를 만나고 싶은지 적어 주세요. (선택)"
          maxLength={INTRO_MAX}
          currentLength={draft.intro.length}
          variant="composer"
        />
      </div>

      <div
        data-page-bottom
        className="sticky bottom-0 z-sticky mt-auto flex flex-col gap-2 border-t border-neutral-150 bg-white pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <p id={`${conditionsId}-privacy`} className="text-body-sm text-neutral-700">
          글에 적은 전화번호와 카카오톡 아이디는 가려져요.
        </p>
        {toast.current && (
          <p role="alert" className="text-sm text-error-500">
            {toast.current.message}
          </p>
        )}
        <Button size="lg" width="full" onClick={handleSubmit} disabled={!request || isPending}>
          {isPending ? '저장 중…' : post ? '수정 완료' : '작성하기'}
        </Button>
      </div>

      <ExitConfirmModal
        open={showGuard}
        onClose={cancelExit}
        onConfirm={() => confirmExit(() => completeExit(leave))}
        title="작성을 그만둘까요?"
        description="지금까지 적은 내용은 저장되지 않아요."
      />
    </div>
  )
}
