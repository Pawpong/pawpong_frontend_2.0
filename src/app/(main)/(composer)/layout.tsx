import { PageFrame } from '@/shared/ui'

// 글쓰기 화면 — 같은 틀에 폭만 1056(분양글 쓰기·명예의 전당 참여 본문과 같은 폭). 상단 바·본문·하단 버튼이 이 폭에 맞는다.
const ComposerLayout = ({ children }: { children: React.ReactNode }) => (
  <PageFrame composer>{children}</PageFrame>
)

export default ComposerLayout
