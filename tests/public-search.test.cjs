const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTypescript: load } = require('./helpers/load-typescript.cjs')

const site = load('src/shared/config/site.ts')
const community = {
  ...load('src/entities/community/model/communityReview.ts'),
  ...load('src/entities/community/model/postHeadline.ts'),
  mapCommunityPostDetail: (post) => post,
}
const { communityPostData } = load('src/app/_lib/publicCommunityPost.ts', {
  'server-only': {},
  '@/shared/config/site': site,
  '@/entities/community/server': community,
})
const post = {
  postId: '0123456789abcdef01234567',
  visibility: 'public',
  status: 'published',
  createdAt: '2026-12-07T01:20:00Z',
  authorNickname: '글쓴이',
  body: '첫 줄을 제목으로\n다음 줄도 본문에 포함합니다.',
  authorId: '비공개 식별자',
  commentPreview: [{ body: '비공개 댓글' }],
  photoUrls: ['/비공개/사진'],
  isSaved: true,
}

test('공개 글은 첫 줄, 본문, 공개 닉네임과 작성일만 검색 문서에 옮긴다', () => {
  const data = communityPostData(post)
  const [article, breadcrumb] = data['@graph']
  assert.equal(article['@type'], 'DiscussionForumPosting')
  assert.equal(article.headline, '첫 줄을 제목으로')
  assert.equal(article.text, post.body)
  assert.deepEqual(article.author, { '@type': 'Person', name: post.authorNickname })
  assert.equal(article.datePublished, post.createdAt)
  assert.equal(article.url, `${site.SITE_URL}/community/post/${post.postId}`)
  assert.equal(breadcrumb.itemListElement.at(-1).item, article.url)
  assert.doesNotMatch(JSON.stringify(data), /비공개|isSaved|authorId|commentPreview/)
})

test('보류·비공개 글과 본문, 작성자, 날짜가 불완전한 글은 구조화하지 않는다', () => {
  for (const overrides of [
    { visibility: 'private' },
    { visibility: 'followers' },
    { status: 'draft' },
    { aiReview: { state: 'held' } },
    { aiReview: {} },
    { body: ' ' },
    { authorNickname: '' },
    { createdAt: 'invalid' },
  ]) {
    assert.equal(communityPostData({ ...post, ...overrides }), null)
  }
})

const loadFaqs = (fetch) =>
  load(
    'src/entities/home/api/home.server.ts',
    { 'server-only': {} },
    {
      fetch,
      process: { env: { NEXT_PUBLIC_API_BASE_URL: 'https://api.example.test/' } },
    },
  ).getInitialAdopterFaqs()

test('첫 화면 FAQ는 회원 정보 없이 일반·공통 문답만 전달한다', async () => {
  const entry = {
    faqId: '1',
    userType: 'adopter',
    question: '질문',
    answer: '답변',
    order: 1,
    category: 'adoption',
  }
  const common = { ...entry, faqId: '2', userType: 'both' }
  const calls = []
  const faqs = await loadFaqs(async (url, init) => {
    calls.push({ url, init })
    return Response.json({
      success: true,
      data: [
        { ...entry, internal: '비공개' },
        common,
        { ...entry, userType: 'breeder' },
        { ...entry, answer: ' ' },
        null,
      ],
    })
  })
  assert.equal(calls[0].url, 'https://api.example.test/api/v2/home/faqs?userType=adopter')
  assert.equal(calls[0].init.credentials, 'omit')
  assert.equal(calls[0].init.headers, undefined)
  assert.deepEqual(faqs, [entry, common])
})

test('FAQ가 비었거나 API가 실패하면 초기 문답 없이 브라우저에서 다시 조회한다', async () => {
  for (const request of [
    async () => Response.json({ success: true, data: [] }),
    async () => Response.json({ success: true, data: [{}] }),
    async () => new Response(null, { status: 503 }),
    async () => {
      throw new Error('timeout')
    },
  ]) {
    assert.equal(await loadFaqs(request), null)
  }
})
