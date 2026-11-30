// next/navigation 대신 — 화면 이동은 기록만 하고 실제로 옮기지 않는다
export const navigation = { pushed: [] as string[], replaced: [] as string[] }

const router = {
  push: (href: string) => void navigation.pushed.push(href),
  replace: (href: string) => void navigation.replaced.push(href),
  back: () => {},
  forward: () => {},
  refresh: () => {},
  prefetch: () => Promise.resolve(),
}

export const useRouter = () => router
export const usePathname = () => window.location.pathname
export const useSearchParams = () => new URLSearchParams(window.location.search)
export const useParams = () => ({})
export const redirect = (href: string) => {
  throw new Error(`redirect: ${href}`)
}
export const notFound = () => {
  throw new Error('notFound')
}
