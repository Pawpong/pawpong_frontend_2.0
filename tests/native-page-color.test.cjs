const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTypescript } = require('./helpers/load-typescript.cjs')
const appFlags = loadTypescript('src/shared/lib/appFlags.ts')

function mountViewport(themeColor = null) {
  const posted = []
  const metas = []
  const makeMeta = (content) => ({
    content,
    isConnected: true,
    getAttribute() {
      return this.content
    },
    remove() {
      this.isConnected = false
    },
  })
  const head = {
    themeColor,
    querySelectorAll: () => metas.filter((meta) => meta.isConnected),
    append: (meta) => metas.push(meta),
  }
  let refresh, cleanup
  const { NativeViewportBridge } = loadTypescript(
    'src/shared/lib/NativeViewportBridge.tsx',
    {
      react: {
        useEffect(effect) {
          cleanup = effect()
        },
      },
      './appFlags': appFlags,
      './nativeBridge': {
        inNativeAppWebView: () => true,
        NATIVE_MESSAGE: { PAGE_COLOR: 'PAGE_COLOR' },
        postNativeMessage: (message) => posted.push(message),
      },
    },
    {
      window: { addEventListener() {}, removeEventListener() {} },
      document: {
        documentElement: {
          getAttribute: () => null,
          setAttribute() {},
          removeAttribute() {},
          style: {},
        },
        head,
        createElement: () => makeMeta(''),
        querySelector: () => (head.themeColor ? { content: head.themeColor } : null),
        addEventListener() {},
        removeEventListener() {},
      },
      MutationObserver: class {
        constructor(callback) {
          refresh = callback
        }
        observe() {}
        disconnect() {}
      },
    },
  )
  NativeViewportBridge()
  return { head, makeMeta, metas, posted, refresh, cleanup }
}

test('화면 색이 바뀔 때만 앱에 PAGE_COLOR 를 보낸다', () => {
  const { head, posted, refresh } = mountViewport('#fdf0d2')
  refresh()
  head.themeColor = null
  refresh()
  assert.deepEqual(posted, [
    { type: 'PAGE_COLOR', color: '#fdf0d2' },
    { type: 'PAGE_COLOR', color: null },
  ])
})

test('화면 전환 중 viewport가 교체되거나 겹쳐도 새 태그까지 전체 화면을 유지한다', () => {
  const { head, makeMeta, metas, refresh, cleanup } = mountViewport()
  const [fallback] = head.querySelectorAll()
  assert.match(fallback.content, /viewport-fit=cover/)
  const first = makeMeta('width=device-width')
  const next = makeMeta('initial-scale=1')
  metas.push(first, next)
  refresh()
  assert.equal(fallback.isConnected, false)
  assert.equal(first.content, appFlags.APP_VIEWPORT)
  assert.equal(next.content, appFlags.APP_VIEWPORT)
  first.remove()
  next.content = 'viewport-fit=auto'
  refresh()
  assert.match(next.content, /viewport-fit=cover/)
  cleanup()
  assert.equal(next.content, 'initial-scale=1')
})
