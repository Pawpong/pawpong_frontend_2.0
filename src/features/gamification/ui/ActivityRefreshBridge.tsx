'use client'
import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { refreshAfterActivity } from '../lib/invalidateActivityViews'

/**
 * 내 점수가 바뀌는 저장(meta.activity)이 끝나면 활동 EXP 가 다시 계산된다. 잠시 뒤 나의 활동과 내 레벨을
 * 다시 받고, 레벨이 바뀌었으면 레벨을 싣는 사용자 정보 캐시도 갱신한다 (나의 활동 화면이 닫혀 있어도).
 * 후기(받은 브리더)·좋아요(글 작성자)처럼 남의 점수만 바꾸는 저장은 표시하지 않는다 — 내 레벨은 그대로다.
 */
export const ActivityRefreshBridge = () => {
  const client = useQueryClient()
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const unsubscribe = client.getMutationCache().subscribe((event) => {
      if (
        event.type !== 'updated' ||
        event.action.type !== 'success' ||
        event.mutation.options.meta?.activity !== true
      )
        return
      clearTimeout(timer)
      timer = setTimeout(() => {
        void client.invalidateQueries({ queryKey: ['gamification', 'private'] })
        void refreshAfterActivity(client)
      }, 1500)
    })
    return () => {
      unsubscribe()
      clearTimeout(timer)
    }
  }, [client])
  return null
}
