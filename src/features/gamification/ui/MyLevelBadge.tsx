import Link from 'next/link'
import { ActivityLevelBadge, type KnownActivityLevel } from '@/entities/gamification'

/**
 * 마이홈 이름 옆 내 레벨. 레벨은 내 프로필(/profile/me) 응답의 activity.level 로 함께 받아
 * 따로 활동 켜짐 확인·내 활동 조회를 하지 않는다 (본인 화면이라 공개 레벨 설정과 무관).
 * 마이홈에서 나의 활동 탭을 뺐으므로 이 배지(모바일)와 사이드바 링크(tab+)가 나의 활동으로 가는 입구다.
 */
export function MyLevelBadge({ level }: { level: KnownActivityLevel | null }) {
  if (!level) return null
  return (
    <Link href="/my-activity" className="inline-flex shrink-0 rounded focus-ring">
      <ActivityLevelBadge level={level} showFamily />
      <span className="sr-only">나의 활동 보기</span>
    </Link>
  )
}
