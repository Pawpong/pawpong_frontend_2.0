const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')

const readConfig = (name) => JSON.parse(fs.readFileSync(`public/.well-known/${name}`, 'utf8'))

const opensApp = (rules, pathname) => {
  const rule = rules.find((item) =>
    new RegExp(`^${item['/'].split('*').join('.*')}$`).test(pathname),
  )
  return !!rule && rule.exclude !== true
}

for (const platform of ['ios', 'android']) {
  test(`${platform}: only managed share links open the app; search destinations stay on the web`, () => {
    const rules =
      platform === 'ios'
        ? readConfig('apple-app-site-association').applinks.details[0].components
        : readConfig('assetlinks.json')[0].relation_extensions[
            'delegate_permission/common.handle_all_urls'
          ].dynamic_app_link_components

    for (const path of ['/l/welcome-2026', '/l/adoption-share']) {
      assert.equal(opensApp(rules, path), true, path)
    }
    for (const path of [
      '/',
      '/home',
      '/explore',
      '/adoption/123',
      '/wanted/123',
      '/community/post/123',
      '/app',
      '/login',
      '/api/auth/callback',
      '/.well-known/assetlinks.json',
      '/level',
      '/l',
      '/links/example',
    ]) {
      assert.equal(opensApp(rules, path), false, path)
    }
  })
}
