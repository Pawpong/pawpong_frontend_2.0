import type { ComponentProps } from 'react'
import { NavigationBar } from './NavigationBar'

// 탭 첫 화면은 뒤로가기를 두지 않는다 — onBack·backHref 를 받지 않아 타입으로 막는다
// 제목은 항상 화면의 h1 (NavigationBar 기본값) — 탭 첫 화면은 본문에 따로 대표 제목을 두지 않는다
type RootHeaderProps = Pick<ComponentProps<typeof NavigationBar>, 'title' | 'right' | 'className'>

/**
 * 하단 탭 루트 화면 머리 — 브랜드 서체 제목 + 오른쪽 24px 아이콘 버튼(edge="both").
 * 웹은 가운데 제목, 앱은 52px 높이·왼쪽 제목. 그 밖의 화면은 NavigationBar(< + 제목)를 쓴다.
 */
export const RootHeader = (props: RootHeaderProps) => (
  <NavigationBar {...props} titleVariant="page" appRoot />
)
