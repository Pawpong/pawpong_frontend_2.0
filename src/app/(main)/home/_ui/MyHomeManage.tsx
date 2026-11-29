import { MenuGroup, MenuLinkRow, type MenuLink } from '@/shared/ui'

interface MyHomeManageProps {
  /** 브리더만 — 신청서 질문 관리·인증 서류 관리. 입양자는 빈 배열 */
  adminLinks: MenuLink[]
  /** 관심 목록·신청·후기·나의 활동·설정 */
  accountLinks: MenuLink[]
}

/**
 * 모바일 마이홈 '관리' 탭 — 태블릿 이상 왼쪽 메뉴 아래 링크와 같은 화면을 설정처럼 묶음 목록으로 둔다.
 * 왼쪽 메뉴는 태블릿 이상에서만 보여, 모바일(앱 마이 탭 포함)은 여기가 입구다.
 */
const MyHomeManage = ({ adminLinks, accountLinks }: MyHomeManageProps) => (
  <div className="py-2">
    {adminLinks.length > 0 && (
      <MenuGroup title="브리더 관리">
        {adminLinks.map((link) => (
          <MenuLinkRow key={link.href} {...link} />
        ))}
      </MenuGroup>
    )}
    <MenuGroup title="내 활동·설정">
      {accountLinks.map((link) => (
        <MenuLinkRow key={link.href} {...link} />
      ))}
    </MenuGroup>
  </div>
)

export { MyHomeManage }
