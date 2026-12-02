'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useBreederFavoriteStackSync } from '@/features/adopter'
import { useAdoptionFavoriteStackSync } from '@/features/adoption'
import { postNativeMessage, subscribeNativeMessage } from '@/shared/lib/nativeBridge'
import {
  STACK_MESSAGE,
  STACK_SHELL_PATH,
  getHistoryIndex,
  hasNativeStack,
  installHistoryIndex,
  isAtStackBase,
  isDetailLayer,
  isStackPath,
  requestOpenScreen,
  setStackBase,
  takeLoginReturn,
} from '@/shared/lib/nativeStack'

/**
 * 앱이 상세 WebView 를 미리 띄워 두고 밀어 올릴 때(UA PawpongStack/) 웹 쪽 연결. 화면에는 아무것도 그리지 않는다.
 * - 루트: 상세 링크 클릭을 가로채 OPEN_SCREEN 을 보낸다. 이 문서는 이동하지 않아 목록이 그대로 남는다.
 * - 상세: 대기 화면에서 STACK_NAVIGATE 를 받아 SPA 로 이동하고, 히스토리가 바뀔 때마다(쿼리만 바뀌어도)
 *   처음 연 화면인지 알린다. 기준 위치는 sessionStorage 에 있어 로그인 완료처럼 문서가 바뀌어도 남는다.
 * - 둘 다: 다른 WebView 에서 바뀐 즐겨찾기를 이 화면 캐시에 반영한다.
 * - 쌓지 않는 곳(브라우저·안드로이드): 상세 뒤로 버튼이 쓸 기록 위치만 센다.
 */
const NativeStackSync = () => {
  useBreederFavoriteStackSync()
  useAdoptionFavoriteStackSync()
  const router = useRouter()

  // 앱이 쌓지 않는 곳(브라우저·안드로이드)도 기록 위치를 센다 — 상세의 뒤로 버튼이 이 문서의 첫 화면이면
  // 웹 뒤로 대신 정한 화면으로 보낸다 (goBackFromScreen). 쌓는 앱은 뒤로를 앱이 판단해 세지 않는다
  useEffect(() => {
    if (!hasNativeStack()) installHistoryIndex(() => {}, { resume: false })
  }, [])

  useEffect(() => {
    if (!hasNativeStack() || isDetailLayer()) return
    // document 캡처 단계 — React 루트(Next Link)보다 먼저 받아 클라이언트 이동을 막는다
    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (!(anchor instanceof HTMLAnchorElement) || (anchor.target && anchor.target !== '_self'))
        return
      if (!requestOpenScreen(new URL(anchor.href))) return
      event.preventDefault()
      event.stopPropagation()
    }
    document.addEventListener('click', handleClick, true)
    return () => document.removeEventListener('click', handleClick, true)
  }, [])

  useEffect(() => {
    if (!hasNativeStack() || !isDetailLayer()) return
    let lastReport = ''
    const reportRoute = () => {
      // 로그인 완료로 로그인 직전 화면에 돌아왔으면 로그인한 상태로 다시 받고, 따로 가려던 곳이 있으면 이어서 간다
      const loginReturn = takeLoginReturn()
      if (loginReturn) {
        router.refresh()
        if (loginReturn.target) router.push(loginReturn.target)
      }
      const url = window.location.pathname + window.location.search
      const atBase = isAtStackBase()
      const report = `${url}|${atBase}`
      if (report === lastReport) return
      lastReport = report
      postNativeMessage({ type: STACK_MESSAGE.STACK_ROUTE, url, atBase })
    }
    installHistoryIndex(reportRoute)
    const stopNavigate = subscribeNativeMessage(STACK_MESSAGE.STACK_NAVIGATE, ({ href }) => {
      if (typeof href !== 'string' || !isStackPath(href)) return
      // 대기 화면을 바꿔 끼운다 — 위치는 그대로라 여기가 '처음 연 화면'이 된다
      setStackBase(getHistoryIndex())
      router.replace(href, { scroll: true })
    })
    const stopReset = subscribeNativeMessage(STACK_MESSAGE.STACK_RESET, () => {
      setStackBase(null)
      router.replace(STACK_SHELL_PATH)
    })
    postNativeMessage({ type: STACK_MESSAGE.STACK_READY })
    // 문서가 새로 떴을 때(로그인 완료 이동 등) 지금 위치를 바로 알린다
    reportRoute()
    return () => {
      stopNavigate()
      stopReset()
    }
  }, [router])

  return null
}

export { NativeStackSync }
