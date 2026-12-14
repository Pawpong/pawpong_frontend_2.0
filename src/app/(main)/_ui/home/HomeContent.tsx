import Image from 'next/image'
import Link from 'next/link'
import type { InitialBanners } from '@/entities/home/server'
import { TEXT } from '@/shared/config'
import { SearchBar } from '@/shared/ui'
import { CareMapEntry } from '@/widgets/care-map-entry'
import { HomeSectionHeader } from './HomeSectionHeader'
import { PreviewBanner } from './PreviewBanner'
import {
  PreviewBreeders,
  PreviewCommunity,
  PreviewPets,
  PreviewWantedPosts,
  PreviewHallOfFame,
  PreviewPlayground,
} from './PreviewFeeds'
// 정적 import 는 파일 해시가 붙은 주소로 immutable 캐시된다. public 경로 문자열은
// max-age=0 이라 홈으로 돌아올 때마다 서버 확인을 기다리느라 아이콘이 깜빡였다.
import catImage from '../../../../../public/images/onboarding/animal-cat-v3.png'
import dogImage from '../../../../../public/images/onboarding/animal-dog-v3.png'
import lizardImage from '../../../../../public/images/onboarding/animal-lizard-v3.png'
import breederImage from '../../../../../public/images/onboarding/member-breeder-v3.png'
import wantedImage from '../../../../../public/images/home/wanted-post-explore.png'

const HOME_SHORTCUTS = [
  { name: '고양이', href: '/explore?type=adoption&category=cat', image: catImage },
  { name: '강아지', href: '/explore?type=adoption&category=dog', image: dogImage },
  { name: '도마뱀', href: '/explore?type=adoption&category=lizard', image: lizardImage },
  { name: '브리더', href: '/explore?type=breeder', image: breederImage },
  { name: '분양 희망', href: '/explore?type=wanted', image: wantedImage },
] as const

/** 그림 요청 높이(px) — 폭은 그림 비율대로 계산한다 */
const ICON_HEIGHT = 112

export const HomeShortcuts = () => {
  return (
    // 그림은 연한 배경의 둥근 네모 안에, 이름은 그 아래. 폰은 세 칸씩 두 줄(3·2, 둘째 줄은 가운데), 태블릿부터 한 줄 다섯 칸
    <div className="flex flex-wrap justify-center gap-y-3">
      {HOME_SHORTCUTS.map((item) => (
        <Link
          key={item.name}
          href={item.href}
          // 칸은 자리 폭 안에서 폰 96px·태블릿부터 128px 까지
          className="group flex min-w-0 basis-1/3 flex-col items-center gap-2 rounded-xl px-1.5 py-1 text-center focus-ring tab:basis-1/5 tab:gap-3 tab:px-2.5"
        >
          {/* 그림 영역은 가로가 조금 더 길다 — 가로로 긴 그림(분양 희망·도마뱀)도 정사각 그림과 비슷한 크기로 보인다 */}
          <span className="flex aspect-square w-full max-w-24 items-center justify-center rounded-3xl border border-primary-100 bg-secondary-50 transition-colors group-hover:border-primary-400 group-hover:bg-secondary-100 motion-reduce:transition-none tab:max-w-32">
            <Image
              src={item.image}
              alt=""
              // 높이를 맞추고 폭은 그림 비율을 따른다 — 가로로 긴 그림(분양 희망)도 다른 그림과 같은 높이로 보인다
              width={Math.round((ICON_HEIGHT * item.image.width) / item.image.height)}
              height={ICON_HEIGHT}
              // 홈 첫 화면에 보이는 작은 아이콘이라 지연 로드·비동기 디코딩을 끈다 (다시 마운트될 때 한 박자 비지 않게)
              loading="eager"
              decoding="sync"
              className="h-2/3 w-4/5 object-contain"
            />
          </span>
          <span className="text-body-s font-semibold text-neutral-850">{item.name}</span>
        </Link>
      ))}
    </div>
  )
}

export const Journey = () => {
  const steps = [
    { title: '살펴보기', text: '동물과 브리더의 공개 정보를 확인해요.' },
    { title: '신청하기', text: '상세 화면에서 입양 신청을 작성해요.' },
    { title: '이야기 나누기', text: '채팅으로 건강과 사육 환경을 상담해요.' },
  ]
  return (
    <section aria-labelledby="home-journey-title" className="bg-secondary-50 section-band">
      <div className="page-shell">
        <HomeSectionHeader
          id="home-journey-title"
          title="입양 진행 순서"
          href="/about"
          linkLabel="이용 방법 보기"
        />
        <ol className="grid gap-5 tab:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="border-t border-primary-200 pt-4">
              <span className="text-body-s font-semibold text-primary-600">0{index + 1}</span>
              <h3 className={`mt-1 ${TEXT.body}`}>{step.title}</h3>
              <p className="mt-1 text-body-s text-neutral-700">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export const HomeContent = ({ initial }: { initial: InitialBanners | null }) => {
  return (
    // 섹션 사이 간격·화면 위아래 끝 여백은 section-stack 한 곳에서 정한다 (섹션은 위아래 여백을 두지 않는다)
    <div className="section-stack">
      <div className="page-shell">
        <PreviewBanner initial={initial} />
      </div>
      <section aria-labelledby="home-explore-title" className="page-shell">
        <div className="section-head-gap flex flex-col gap-4 tab:flex-row tab:items-center tab:justify-between tab:gap-8">
          <div className="shrink-0">
            {/* 홈의 유일한 화면 제목 — 섹션 제목보다 한 단계 크다 */}
            <h1 id="home-explore-title" className={TEXT.display}>
              반려동물 · 브리더 찾기
            </h1>
            <p className="mt-1 text-body-s text-neutral-700">
              동물과 브리더의 정보를 한곳에서 살펴보세요.
            </p>
          </div>
          <div className="w-full tab:max-w-[25rem]">
            <SearchBar appearance="outline" />
          </div>
        </div>
        <HomeShortcuts />
      </section>
      <PreviewPets title="분양 가능한 동물" />
      <PreviewWantedPosts />
      <PreviewBreeders />
      <PreviewHallOfFame />
      <PreviewPlayground />
      <Journey />
      <PreviewCommunity />
      <div className="page-shell">
        <CareMapEntry />
      </div>
    </div>
  )
}
