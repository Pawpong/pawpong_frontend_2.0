import 'server-only'
import type { ApiResponseFull, BannerDto, FaqDto } from '@/shared/types'

/** 서버에서 미리 받은 배너. 시각처럼 매번 바뀌는 값을 넣으면 재생성마다 ISR Write 가 생기므로 넣지 않는다. */
export interface InitialBanners {
  banners: BannerDto[]
}

// 운영자가 편집하는 공개 배너와 FAQ는 5분 단위로 갱신한다.
const HOME_REVALIDATE_SECONDS = 300
// 재검증은 사용자 요청을 기다리게 하지 않는 백그라운드 재생성이라 공유 메타 조회와 같은 3초를 준다.
// 1.5초로는 배포 빌드 때 받지 못해 첫 재검증 전까지 배너 없는 HTML 이 나갔다.
const HOME_TIMEOUT_MS = 3000

/**
 * 홈 첫 배너를 HTML 에 바로 싣기 위한 익명 조회.
 * 브라우저가 화면 코드를 받고 배너 API 를 다시 부른 뒤에야 이미지를 요청하던 순서를 없앤다.
 * 실패하면 null 을 돌려 기존 클라이언트 조회로 그대로 동작한다.
 */
export async function getInitialBanners(): Promise<InitialBanners | null> {
  const banners = await getPublicHomeList<BannerDto>('banners')
  return banners && { banners }
}

export async function getInitialAdopterFaqs(): Promise<FaqDto[] | null> {
  const rows = await getPublicHomeList<FaqDto>('faqs?userType=adopter')
  if (!rows) return null
  const faqs = rows
    .filter(
      (row) =>
        (row?.userType === 'adopter' || row?.userType === 'both') &&
        typeof row.faqId === 'string' &&
        row.faqId.trim() &&
        typeof row.question === 'string' &&
        row.question.trim() &&
        typeof row.answer === 'string' &&
        row.answer.trim(),
    )
    .map(({ faqId, question, answer, category, userType, order }) => ({
      faqId,
      question,
      answer,
      category,
      userType,
      order,
    }))
  return faqs.length ? faqs : null
}

async function getPublicHomeList<T>(path: string): Promise<T[] | null> {
  const origin = process.env.NEXT_PUBLIC_API_BASE_URL
  if (!origin) return null
  try {
    const response = await fetch(`${origin.replace(/\/+$/, '')}/api/v2/home/${path}`, {
      credentials: 'omit',
      next: { revalidate: HOME_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(HOME_TIMEOUT_MS),
    })
    if (!response.ok) return null
    const body: ApiResponseFull<T[]> = await response.json()
    return body.success === true && Array.isArray(body.data) ? body.data : null
  } catch {
    return null
  }
}
