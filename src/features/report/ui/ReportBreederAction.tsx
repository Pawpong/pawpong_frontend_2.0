'use client'

import type { ReportBreederPayload } from '@/shared/types'
import { ReportAction, useReportFlow } from '@/shared/ui'
import { useReportBreeder } from '../api/report.mutations'

const BREEDER_REPORT_OPTIONS = [
  { value: 'no_contract', label: '계약서 미작성' },
  { value: 'false_info', label: '허위 정보 제공' },
  { value: 'inappropriate_content', label: '부적절한 콘텐츠' },
  { value: 'poor_conditions', label: '열악한 사육 환경' },
  { value: 'fraud', label: '사기 의심' },
  { value: 'other', label: '기타' },
] satisfies { value: ReportBreederPayload['reason']; label: string }[]

const REPORTED_MESSAGE = '신고를 접수했어요. 운영팀이 내용을 검토할 예정이에요.'

/** 분양 상세의 브리더 신고 깃발 버튼 */
export const ReportBreederAction = ({ breederId }: { breederId: string }) => {
  const reportBreeder = useReportBreeder()
  return (
    <ReportAction
      triggerVariant="flag"
      targetLabel="브리더"
      options={BREEDER_REPORT_OPTIONS}
      requireOtherDescription
      onSubmit={async (data) => {
        await reportBreeder.mutateAsync({ breederId, ...data })
        return REPORTED_MESSAGE
      }}
    />
  )
}

/** 다른 ⋮ 메뉴(브리더 홈)의 신고 항목에 request 를 걸고, dialogs 는 메뉴 바깥에 렌더한다. */
export const useReportBreederFlow = (breederId: string) => {
  const reportBreeder = useReportBreeder()
  return useReportFlow({
    targetLabel: '브리더',
    options: BREEDER_REPORT_OPTIONS,
    requireOtherDescription: true,
    onSubmit: async (data) => {
      await reportBreeder.mutateAsync({ breederId, ...data })
      return REPORTED_MESSAGE
    },
  })
}
