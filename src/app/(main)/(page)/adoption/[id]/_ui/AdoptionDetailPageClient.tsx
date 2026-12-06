'use client'

import { useParams } from 'next/navigation'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { hidesLoadedContent, loadErrorView, type LoadErrorKind } from '@/shared/api'
import { LoadErrorState } from '@/shared/ui'
import { adoptionQueries } from '@/entities/adoption'
import { AdoptionDetailContent } from './AdoptionDetailContent'
import { AdoptionDetailSkeleton } from './AdoptionDetailSkeleton'
import { mapAdoptionDetail } from '../_lib/mapAdoptionDetail'

// 분양 상세 API 는 없는 분양글·형식이 틀린 ID 를 400 으로 준다 (404 도 함께 허용)
const ADOPTION_GONE: readonly LoadErrorKind[] = ['badRequest', 'notFound']

const AdoptionDetailPageClient = () => {
  const params = useParams<{ id: string }>()
  const petId = params.id

  const detailQuery = useQuery({
    ...adoptionQueries.detail(petId),
    refetchOnMount: 'always',
    throwOnError: false,
  })
  const { data } = detailQuery
  // 브리더의 다른 분양건 — 상세 응답에 없어 목록 API로 별도 조회(브리더 id를 알아야 하므로 상세 이후)
  const { data: otherPets } = useInfiniteQuery({
    ...adoptionQueries.breederPets(data?.breederId ?? '', petId),
    refetchOnMount: 'always',
    throwOnError: false,
  })

  if (detailQuery.isPending) return <AdoptionDetailSkeleton />

  // 최신 응답으로 판단한다 — 내려간 분양글(없음)은 캐시가 있어도 본문·신청 버튼을 내리고,
  // 일시 실패(5xx·네트워크)는 보던 본문을 그대로 두고 위에 작게 알린다
  // (전에는 재조회가 어떤 오류든 본문을 내렸다 — 의도적으로 바꾼 부분)
  const view = detailQuery.isError ? loadErrorView(detailQuery.error, ADOPTION_GONE) : null
  const errorProps = {
    view: view ?? 'failed',
    goneMessage: '삭제되었거나 찾을 수 없는 분양글이에요.',
    exit: { label: '분양 둘러보기', href: '/explore?type=adoption' },
    failedMessage: '분양글을 불러오지 못했어요.',
    onRetry: () => void detailQuery.refetch(),
    isRetrying: detailQuery.isFetching,
    returnUrl: `/adoption/${petId}`,
  }

  if (!data || hidesLoadedContent(view)) {
    return (
      <LoadErrorState
        {...errorProps}
        className="min-h-[calc(100dvh-3rem)] tab:min-h-[calc(100dvh-3.5rem)]"
      />
    )
  }

  return (
    <>
      {view && <LoadErrorState {...errorProps} layout="inline" />}
      <AdoptionDetailContent detail={mapAdoptionDetail(data, otherPets?.pages[0]?.items)} />
    </>
  )
}

export { AdoptionDetailPageClient }
