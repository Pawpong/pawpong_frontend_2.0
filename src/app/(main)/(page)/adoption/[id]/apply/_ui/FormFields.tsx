import type { ReactNode } from 'react'
import {
  Controller,
  type Control,
  type FieldPath,
  type UseFormRegister,
  type UseFormWatch,
} from 'react-hook-form'
import { Checkbox, Input, TextLabel, TextareaField } from '@/shared/ui'
import { cn } from '@/shared/lib/cn'
import type { ApplicationFormQuestion } from '@/shared/types'
import type { ApplicationFormValues, ApplicationTextField } from '../_lib/schema'

// [refactored] textarea 글자 수 제한(100)을 공통 컴포넌트 옆으로 이동 (ApplicationForm에서 옮겨옴)
const TEXTAREA_MAX_LENGTH = 100

// [refactored] 라벨 + 필드 래퍼 — 라벨은 공통 TextLabel(Figma 926-25253 label-필수)에 위임
const LabeledField = ({
  title,
  size = 'md',
  gap = 'gap-1',
  requirement = '필수',
  children,
}: {
  title: string
  size?: 'md' | 'lg'
  gap?: 'gap-1' | 'gap-5'
  requirement?: '필수' | '선택'
  children: ReactNode
}) => (
  <div className={cn('flex flex-col', gap)}>
    <TextLabel size="14" requirement={requirement} className={cn(size === 'lg' && 'tab:text-base')}>
      {title}
    </TextLabel>
    {children}
  </div>
)

// [refactored] LabeledField + TextareaField + 글자 수 카운터 패턴(5회 반복) 통합
const CountedTextareaField = ({
  title,
  placeholder,
  name,
  register,
  watch,
  requirement = '필수',
}: {
  title: string
  placeholder: string
  name: ApplicationTextField
  register: UseFormRegister<ApplicationFormValues>
  watch: UseFormWatch<ApplicationFormValues>
  requirement?: '필수' | '선택'
}) => (
  <LabeledField title={title} requirement={requirement}>
    <TextareaField
      placeholder={placeholder}
      maxLength={TEXTAREA_MAX_LENGTH}
      currentLength={watch(name)?.length ?? 0}
      {...register(name)}
    />
  </LabeledField>
)

// [refactored] 읽기 전용 입력(입양하는 동물) — 규격이 공통 Input과 같아 readOnly로 대체
const ReadonlyInput = ({ value }: { value: string }) => <Input readOnly value={value} />

/** 브리더가 신청서 질문 관리에서 추가한 커스텀 질문 — 간편 등록은 항상 textarea 타입이지만
 * 전체 수정 API로 만든 다른 타입도 있을 수 있어 textarea가 아니면 Input으로 대체한다. */
const CustomQuestionField = ({
  question,
  value,
  onChange,
}: {
  question: ApplicationFormQuestion
  value: string
  onChange: (value: string) => void
}) => (
  <LabeledField title={question.label} requirement={question.required ? '필수' : '선택'}>
    {question.type === 'textarea' ? (
      <TextareaField
        placeholder={question.placeholder || '답변을 입력해주세요'}
        maxLength={TEXTAREA_MAX_LENGTH}
        currentLength={value.length}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    ) : (
      <Input
        placeholder={question.placeholder || '답변을 입력해주세요'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    )}
  </LabeledField>
)

// 체크박스 — 공통 Checkbox(기본 large 24px) + 라벨 lg/medium 14→탭+ 16
const CheckboxField = ({
  control,
  name,
  label,
}: {
  control: Control<ApplicationFormValues>
  name: FieldPath<ApplicationFormValues>
  label: string
}) => (
  <Controller
    control={control}
    name={name}
    render={({ field }) => (
      // [refactored] 브랜드 스타일이 공통 Checkbox 기본값으로 이동 — 커스텀 className 제거
      <label className="flex w-full cursor-pointer items-center gap-1.5">
        <Checkbox checked={!!field.value} onCheckedChange={(v) => field.onChange(v === true)} />
        <span className="flex-1 text-sm leading-[1.5] font-medium text-neutral-850 tab:text-base">
          {label}
        </span>
      </label>
    )}
  />
)

export { LabeledField, CountedTextareaField, ReadonlyInput, CheckboxField, CustomQuestionField }
