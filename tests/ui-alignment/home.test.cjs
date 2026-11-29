const { test } = require('node:test')
const assert = require('node:assert/strict')
const { source } = require('./fixtures/alignment.fixture.cjs')

test('홈 게시글(마이홈·공개 홈)은 1열 피드 카드 하나로 그리고 폭을 꽉 채워 좁은 폰에서도 가로로 넘치지 않음', () => {
  const grid = source('src/app/(main)/home/_ui/HomePostGrid.tsx')
  assert.match(grid, /const FEED_LIST = 'mx-auto flex w-full max-w-\[40rem\] flex-col/)
  assert.match(grid, /<CommunityProfileFeedCard/)
  // 고정 폭 격자가 남아 있으면 360px 이하 폰에서 가로로 넘친다
  assert.doesNotMatch(grid, /grid-cols-\[repeat\(3/)
})

test('공통 탭 바는 116px 표시선 모양을 유지하되 좁은 폰에서 바 밖으로 나간 부분만 잘라 페이지를 밀지 않음', () => {
  const bar = source('src/shared/ui/TabBar.tsx')
  assert.match(bar, /'frame-bleed overflow-x-clip border-b border-neutral-300 bg-white'/)
  assert.match(source('src/shared/ui/Tabs.tsx'), /after:w-\[7\.25rem\] after:max-w-full/)
})

test('마이홈 왼쪽 메뉴 링크는 모바일 전체 메뉴에도 있고, 브리더 전용 링크는 브리더에게만 보임', () => {
  const { loadTypescript } = require('../helpers/load-typescript.cjs')
  const { MOBILE_MENU_ITEMS } = loadTypescript('src/widgets/gnb/ui/NavItems.ts')
  const { BREEDER_MY_HOME_SIDE_LINKS, MY_HOME_SIDE_LINKS } = loadTypescript(
    'src/app/(main)/home/_lib/constants.ts',
  )
  // 왼쪽 메뉴는 태블릿 이상에서만 보여 모바일은 전체 메뉴가 유일한 입구다
  const menu = new Map(MOBILE_MENU_ITEMS.map((item) => [item.href, item]))
  for (const link of BREEDER_MY_HOME_SIDE_LINKS) assert.ok(menu.has(link.href), link.href)
  const adopterHrefs = new Set(MY_HOME_SIDE_LINKS.map((link) => link.href))
  for (const link of BREEDER_MY_HOME_SIDE_LINKS.filter((item) => !adopterHrefs.has(item.href))) {
    assert.equal(menu.get(link.href).breederOnly, true, link.href)
  }
  assert.match(source('src/widgets/gnb/ui/MobileMenu.tsx'), /\(isBreeder \|\| !item\.breederOnly\)/)
})

test('모바일 마이홈은 AI 사진 탭 자리에 관리 탭을 두고, 태블릿 이상 왼쪽 메뉴에는 관리 탭을 넣지 않음', () => {
  const { loadTypescript } = require('../helpers/load-typescript.cjs')
  const { MY_HOME_TABS, BREEDER_MY_HOME_TABS, BREEDER_ADMIN_LINKS } = loadTypescript(
    'src/app/(main)/home/_lib/constants.ts',
  )
  for (const tabs of [MY_HOME_TABS, BREEDER_MY_HOME_TABS]) {
    const values = tabs.map((tab) => tab.value)
    assert.ok(!values.includes('ai-photos'))
    assert.deepEqual(tabs.at(-1), { value: 'manage', label: '관리', mobileOnly: true })
  }
  assert.deepEqual(
    BREEDER_ADMIN_LINKS.map((link) => link.href),
    ['/adoption/application-form', '/profile/verification'],
  )
  assert.match(
    source('src/app/(main)/home/_ui/HomeTabs.tsx'),
    /\.filter\(\(tab\) => !tab\.mobileOnly\)/,
  )
  const content = source('src/app/(main)/home/_ui/MyHomeContent.tsx')
  assert.match(content, /<TabsContent value="manage">\s*<MyHomeManage/)
  assert.match(content, /adminLinks=\{isBreeder \? BREEDER_ADMIN_LINKS : \[\]\}/)
})
