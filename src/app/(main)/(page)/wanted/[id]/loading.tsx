import { AsyncState } from '@/shared/ui'

const WantedPostLoading = () => (
  <AsyncState status="loading" message="분양 희망 글을 불러오는 중이에요." />
)

export default WantedPostLoading
