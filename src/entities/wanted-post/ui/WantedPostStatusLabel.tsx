import { StatusLabel } from '@/shared/ui'
import type { WantedPostStatus } from '@/shared/types'

const STATUS = {
  open: { tone: 'available', label: '찾는 중' },
  adopted: { tone: 'done', label: '입양 완료' },
} as const

export const WantedPostStatusLabel = ({ status }: { status: WantedPostStatus }) => (
  <StatusLabel tone={STATUS[status].tone} size="sm">
    {STATUS[status].label}
  </StatusLabel>
)
