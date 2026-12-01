import Image from 'next/image'
import { AppIconReviewEntry } from './AppIconReviewEntry'

// 언덕 윗선의 높이 (한 칸 = 픽셀 한 계단)
const HILL_STEPS = [0, 1, 1, 2, 3, 3, 4, 4, 4, 5, 5, 5, 5, 5, 4, 4, 4, 3, 3, 2, 1, 1, 0]
const HILL_HEIGHT = 6

/** 로그인 화면 위쪽 그림 — 버터색 하늘, 앱 아이콘과 인사말, 픽셀 언덕에 앉은 세 친구. */
const LoginScene = ({ reviewHref }: { reviewHref: string }) => (
  // 앱은 상태 표시줄 자리가 흰색이라 맨 위는 흰색에서 시작해 버터색으로 이어지게 한다
  <div className="flex flex-1 flex-col bg-linear-to-b from-white to-secondary-100 to-[8rem]">
    <header className="flex flex-1 flex-col items-center justify-end gap-3 px-4 pt-6 pb-4 text-center tall:gap-5 tall:pt-8 tall:pb-8">
      <AppIconReviewEntry reviewHref={reviewHref} />
      <h1 className="font-cafe24 text-2xl leading-[1.5] text-neutral-850">
        어서 와요,
        <br />
        기다리고 있었어요
      </h1>
    </header>

    <div className="relative" aria-hidden="true">
      <div className="absolute inset-x-0 bottom-5 z-1 flex items-end justify-center">
        <Image
          src="/images/onboarding/animal-dog-v3.png"
          alt=""
          width={112}
          height={112}
          priority
          className="size-24 tall:size-28"
        />
        <Image
          src="/images/onboarding/animal-cat-v3.png"
          alt=""
          width={96}
          height={96}
          priority
          className="mb-3 size-20 tall:size-24"
        />
        <Image
          src="/images/onboarding/animal-lizard-v3.png"
          alt=""
          width={112}
          height={112}
          priority
          className="size-24 tall:size-28"
        />
      </div>
      <div className="h-18 tall:h-20" />
      <svg
        viewBox={`0 0 ${HILL_STEPS.length} ${HILL_HEIGHT}`}
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        className="block h-12 w-full fill-white"
      >
        {HILL_STEPS.map((step, x) => (
          // 폭을 조금 겹쳐 계단 사이에 바탕이 비치지 않게 한다
          <rect key={x} x={x} y={HILL_HEIGHT - 1 - step} width={1.02} height={step + 1} />
        ))}
      </svg>
    </div>
  </div>
)

export { LoginScene }
