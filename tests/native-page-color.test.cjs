const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTypescript } = require('./helpers/load-typescript.cjs')

// 앱 안에서 화면 theme-color 를 PAGE_COLOR 로 알리고, 바뀔 때만 다시 보낸다 (앱이 상태바 자리를 칠한다)
test('화면 색이 바뀔 때만 앱에 PAGE_COLOR 를 보낸다', () => {
  const posted = []
  let onHeadChange
  let themeMeta = { content: '#fdf0d2' }
  const viewportMeta = { isConnected: true, getAttribute: () => null, setAttribute() {} }
  const document = {
    documentElement: { getAttribute: () => null, setAttribute() {}, style: {} },
    head: { append() {} },
    querySelector: (selector) => (selector.includes('theme-color') ? themeMeta : viewportMeta),
    addEventListener() {},
    removeEventListener() {},
  }
  const { NativeViewportBridge } = loadTypescript(
    'src/shared/lib/NativeViewportBridge.tsx',
    {
      react: { useEffect: (effect) => effect() },
      './nativeBridge': {
        inNativeAppWebView: () => true,
        NATIVE_MESSAGE: { PAGE_COLOR: 'PAGE_COLOR' },
        postNativeMessage: (message) => posted.push(message),
      },
    },
    {
      window: { addEventListener() {}, removeEventListener() {} },
      document,
      MutationObserver: class {
        constructor(callback) {
          onHeadChange = callback
        }
        observe() {}
        disconnect() {}
      },
    },
  )

  NativeViewportBridge()
  onHeadChange() // 색이 그대로면 다시 보내지 않는다
  themeMeta = null // 색 없는 화면으로 이동
  onHeadChange()

  assert.deepEqual(posted, [
    { type: 'PAGE_COLOR', color: '#fdf0d2' },
    { type: 'PAGE_COLOR', color: null },
  ])
})
