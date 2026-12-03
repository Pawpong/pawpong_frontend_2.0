import { QueryClient, QueryClientProvider, useInfiniteQuery } from '@tanstack/react-query'
import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { InfiniteScrollTrigger } from '@/shared/ui'

// 다음 페이지가 실패하면 같은 요청을 끝없이 다시 보내던 문제 (#740 — 커뮤니티 2페이지 503 에 6.5초 동안 11번)

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const renderList = (failSecondPageTimes: number) => {
  const calls: number[] = []
  let failures = 0
  const List = () => {
    const query = useInfiniteQuery({
      queryKey: ['retry-test', failSecondPageTimes],
      initialPageParam: 1,
      queryFn: async ({ pageParam }) => {
        calls.push(pageParam)
        if (pageParam === 2 && failures < failSecondPageTimes) {
          failures += 1
          throw new Error('503')
        }
        return { page: pageParam, items: [`항목 ${pageParam}`] }
      },
      getNextPageParam: (last) => (last.page < 2 ? last.page + 1 : undefined),
    })
    return (
      <>
        {query.data?.pages.map((p) => (
          <p key={p.page}>{p.items[0]}</p>
        ))}
        <InfiniteScrollTrigger
          onIntersect={() => void query.fetchNextPage()}
          hasNextPage={query.hasNextPage}
          isFetchingNextPage={query.isFetchingNextPage}
          isError={query.isFetchNextPageError}
        />
      </>
    )
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return {
    calls,
    screen: render(
      <QueryClientProvider client={client}>
        <List />
      </QueryClientProvider>,
    ),
  }
}

test('다음 페이지가 실패하면 자동 요청을 멈추고, 다시 시도를 눌러야만 한 번 더 부른다', async () => {
  const { calls } = renderList(1)

  // 실패 안내 칸과 그 안의 다시 시도 버튼이 나타난다
  await expect.element(page.getByRole('alert')).toBeVisible()
  await expect.element(page.getByRole('button', { name: '다시 시도' })).toBeVisible()
  // 트리거가 화면 안에 있어도 실패한 뒤에는 더 부르지 않는다
  await wait(1500)
  expect(calls.filter((p) => p === 2)).toHaveLength(1)

  await page.getByRole('button', { name: '다시 시도' }).click()
  await expect.element(page.getByText('항목 2')).toBeVisible()
  expect(calls.filter((p) => p === 2)).toHaveLength(2)
})

test('실패가 없으면 트리거가 보일 때 다음 페이지를 한 번만 불러온다', async () => {
  const { calls } = renderList(0)

  await expect.element(page.getByText('항목 2')).toBeVisible()
  await wait(500)
  expect(calls).toEqual([1, 2])
})
