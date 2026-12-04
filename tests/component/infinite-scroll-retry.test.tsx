import { QueryClient, QueryClientProvider, useInfiniteQuery } from '@tanstack/react-query'
import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { InfiniteScrollTrigger } from '@/shared/ui'

// 다음 페이지가 실패하면 같은 요청을 끝없이 다시 보내던 문제 (#740 — 커뮤니티 2페이지 503 에 6.5초 동안 11번)
// 감시(IntersectionObserver)가 다시 붙는 시점에서 생긴 버그라 실제 브라우저에서 확인한다.

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const LAST_PAGE = 3

const renderList = ({ failSecondPageTimes = 0, enabled = true } = {}) => {
  const calls: number[] = []
  let failures = 0
  const List = () => {
    const query = useInfiniteQuery({
      queryKey: ['retry-test', failSecondPageTimes, enabled],
      initialPageParam: 1,
      queryFn: async ({ pageParam }) => {
        calls.push(pageParam)
        if (pageParam === 2 && failures < failSecondPageTimes) {
          failures += 1
          throw new Error('503')
        }
        return { page: pageParam, items: [`항목 ${pageParam}`] }
      },
      getNextPageParam: (last) => (last.page < LAST_PAGE ? last.page + 1 : undefined),
    })
    return (
      <>
        {query.data?.pages.map((p) => (
          <p key={p.page}>{p.items[0]}</p>
        ))}
        <InfiniteScrollTrigger query={query} enabled={enabled} />
      </>
    )
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <List />
    </QueryClientProvider>,
  )
  return { calls }
}

test('2페이지가 실패하면 자동 요청을 멈추고, 다시 시도 한 번으로 성공하면 자동 로드가 이어진다', async () => {
  const { calls } = renderList({ failSecondPageTimes: 1 })

  // 실패 안내 칸과 그 안의 다시 시도 버튼이 나타난다
  await expect.element(page.getByRole('alert')).toBeVisible()
  // 트리거가 화면 안에 있어도 실패한 뒤에는 더 부르지 않는다
  await wait(1500)
  expect(calls.filter((p) => p === 2)).toHaveLength(1)

  await page.getByRole('button', { name: '다시 시도' }).click()
  await expect.element(page.getByText('항목 2')).toBeVisible()
  // 성공하면 감시가 다시 붙어 3페이지는 누르지 않아도 불러온다
  await expect.element(page.getByText(`항목 ${LAST_PAGE}`)).toBeVisible()
  await wait(500)
  expect(calls).toEqual([1, 2, 2, 3])
})

test('실패가 없으면 트리거가 보일 때 다음 페이지를 한 번씩만 불러온다', async () => {
  const { calls } = renderList()

  await expect.element(page.getByText(`항목 ${LAST_PAGE}`)).toBeVisible()
  await wait(500)
  expect(calls).toEqual([1, 2, 3])
})

test('화면이 자동 로드를 끄면 다음 페이지를 부르지 않고 아무것도 그리지 않는다', async () => {
  const { calls } = renderList({ enabled: false })

  await expect.element(page.getByText('항목 1')).toBeVisible()
  await wait(500)
  expect(calls).toEqual([1])
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
})
