const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createElement } = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loadTypescript: load } = require('./helpers/load-typescript.cjs')

const MEMO = Symbol.for('react.memo')

test('커뮤니티 카드는 기본 비교 memo 라 글 원본·가드·주제 이름이 바뀌면 다시 그리고, 값은 모두 받은 props 로 만든다', () => {
  let seen
  const { CommunityFeedItem } = load('src/app/(main)/(page)/community/_ui/CommunityFeedItem.tsx', {
    '@/entities/gamification': {
      ActivityLevelBadge: () => null,
      toActivityLevel: (level) => level ?? null,
    },
    '@/entities/community': { toCommunityPreviewProps: (post) => ({ postId: post.postId }) },
    '@/features/community': {
      ConnectedFeedCard: (props) => {
        seen = props
        return null
      },
    },
    './CommunityFeedMeta': { CommunityFeedMeta: () => null },
    './FeedFollowButton': { FeedFollowButton: () => null },
  })
  // 비교 함수를 따로 두면 글 원본·함수 변경을 놓칠 수 있다 — 기본 얕은 비교만 쓴다
  assert.equal(CommunityFeedItem.$$typeof, MEMO)
  assert.equal(CommunityFeedItem.compare, null)

  const edits = []
  const topicLabel = (key) => `label:${key}`
  const render = (post, isMine) =>
    renderToStaticMarkup(
      createElement(CommunityFeedItem, {
        post,
        isMine,
        preload: false,
        experienceEnabled: true,
        guard: (action) => action,
        topicLabel,
        onFilter: () => {},
        onEdit: (id) => edits.push(['edit', id]),
        onDelete: (id) => edits.push(['delete', id]),
      }),
    )

  render({ postId: 'p1', authorId: 'a', isFollowingAuthor: true, experience: null }, true)
  assert.equal(seen.followAction.props.isFollowing, true)
  assert.equal(seen.metaSlot.props.topicLabel, topicLabel)
  seen.onEdit()
  seen.onDelete()
  assert.deepEqual(edits, [
    ['edit', 'p1'],
    ['delete', 'p1'],
  ])

  render({ postId: 'p2', authorId: 'a', experience: null }, false)
  assert.equal(seen.followAction.props.isFollowing, false)
  assert.equal(seen.onEdit, undefined)
  assert.equal(seen.onDelete, undefined)
})

test('분양 카드 변환은 같은 원본이면 같은 결과를 주고, 찜이 바뀐 새 원본이면 최신 값의 새 결과를 준다', () => {
  const { mapAdoptionCard } = load('src/shared/lib/mapAdoptionCard.ts', {
    '@/shared/lib/formatDate': { formatDate: (value) => `date:${value}` },
    '@/shared/lib/formatBirthDate': { formatBirthDate: (value) => `birth:${value}` },
    '@/shared/lib/petCategory': { petTypeToCategory: (value) => value },
  })
  const raw = {
    petId: 'pet-1',
    name: '콩이',
    gender: 'male',
    birthDate: '2026-01-01',
    primaryPhotoUrl: '',
    photoUrls: [],
    status: 'available',
    petType: 'dog',
    inquiryCount: 0,
    favoriteCount: 1,
    viewCount: 2,
    isFavorited: false,
    isPopular: false,
    createdAt: '2026-11-01',
  }
  const first = mapAdoptionCard(raw)
  // 새 페이지가 붙어 목록 전체를 다시 변환해도 기존 카드는 같은 객체 — memo 카드가 다시 그려지지 않는다
  assert.equal(mapAdoptionCard(raw), first)
  assert.equal(first.isFavorited, false)

  // 찜 토글은 캐시에 새 원본 객체를 넣는다 — 새 결과가 최신 값을 가져야 카드가 바뀐다
  const favorited = { ...raw, isFavorited: true, favoriteCount: 2 }
  const second = mapAdoptionCard(favorited)
  assert.notEqual(second, first)
  assert.equal(second.isFavorited, true)
  assert.equal(second.favoriteCount, 2)
  assert.equal(mapAdoptionCard(favorited), second)
})

test('탐색 분양·브리더 카드도 기본 비교 memo 로 원본(또는 같은 원본의 변환 결과)을 그대로 받는다', () => {
  const fs = require('node:fs')
  const grid = fs.readFileSync('src/features/adoption/ui/FavoriteAdoptionCard.tsx', 'utf8')
  assert.match(grid, /const FavoriteAdoptionGridCard = memo\(function FavoriteAdoptionGridCard\(/)
  // 브리더 카드는 탐색과 홈 미리보기가 같이 쓴다 (BreederCard.tsx 의 BreederListCard)
  const card = fs.readFileSync('src/app/(main)/home/_ui/BreederCard.tsx', 'utf8')
  assert.match(card, /const BreederListCard = memo\(function BreederListCard\(/)
  const breeder = fs.readFileSync(
    'src/app/(main)/(page)/explore/_ui/BreederExploreContent.tsx',
    'utf8',
  )
  // 변환은 memo 경계 안에서 — renderItem 에서 새 객체를 만들어 넘기면 memo 가 소용없다
  assert.match(
    breeder,
    /renderItem=\{\(breeder, index\) => \(?\s*<BreederListCard breeder=\{breeder\} preload=\{index < 4\} \/>/,
  )
})
