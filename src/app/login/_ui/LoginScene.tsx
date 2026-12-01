import Image from 'next/image'
import { AppIconReviewEntry } from './AppIconReviewEntry'

// 언덕 윗선의 높이 (한 칸 = 픽셀 한 계단)
const HILL_STEPS = [0, 1, 1, 2, 3, 3, 4, 4, 4, 5, 5, 5, 5, 5, 4, 4, 4, 3, 3, 2, 1, 1, 0]
const HILL_HEIGHT = Math.max(...HILL_STEPS) + 1

// 언덕에 앉은 순서. 가운데(고양이)는 언덕이 높은 만큼 올려 앉힌다
const PETS = [
  { name: 'dog', size: 112, className: 'size-24 tall:size-28' },
  { name: 'cat', size: 96, className: 'mb-3 size-20 tall:size-24' },
  { name: 'lizard', size: 112, className: 'size-24 tall:size-28' },
]

/** 로그인 화면 위쪽 그림 — 버터색 하늘, 앱 아이콘과 인사말, 픽셀 언덕에 앉은 세 친구. */
const LoginScene = ({ reviewHref }: { reviewHref: string }) => (
  <div className="flex flex-1 flex-col bg-secondary-100">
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
        {PETS.map(({ name, size, className }) => (
          <Image
            key={name}
            src={`/images/onboarding/animal-${name}-v3.png`}
            alt=""
            width={size}
            height={size}
            priority
            className={className}
          />
        ))}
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
