<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Test layers

Put each check in the lowest layer that can catch the bug. When a bug escapes, add a test at the layer that would have caught it.

| Layer     | Tool · location · command                                                           | What belongs here                                                                                                                                                                                                                                                                   |
| --------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit      | `node:test` · `tests/**/*.test.cjs` · `pnpm test`                                   | Rules, calculations, request/response mapping. Load and run the code (`tests/helpers/load-typescript.cjs`); do not assert on source text unless the rule is about the code itself (imports, config)                                                                                 |
| Component | Vitest browser mode (WebKit) · `tests/component/*.test.tsx` · `pnpm test:component` | What a user sees and does on one screen: a field is visible, a button is enabled, the request body is right. Prime the query cache instead of calling the server and intercept `apiClient`; only Next-only modules are stubbed (`tests/component/stubs/`). Needs Node 24 (`.nvmrc`) |
| E2E       | Playwright · `e2e/` · `pnpm test:e2e`                                               | Only flows that stop the service when broken: login, writing a post, adoption, browse → detail, app bridge. New screens get component tests, not E2E                                                                                                                                |

- Every PR runs types, lint, FSD, format and unit tests, with component tests in a parallel job. E2E runs after each deploy and gates production.
- Keep the whole E2E run under about 2 minutes. It gates production, so each added test is another way to block a good deploy; trim before adding.
- A test that types the review account password must set `test.use({ trace: 'off' })` — failure artifacts are public.

## E2E before shipping to dev

If you changed page structure (links, buttons, titles, routes, headers) or the app bridge (`src/shared/lib/nativeBridge.ts`, `src/shared/lib/nativeStack.ts`, `src/widgets/bottom-nav`), run E2E against your local server before merging into `dev`:

```
pnpm dev                                         # another terminal
E2E_BASE_URL=http://localhost:3000 pnpm test:e2e # 1–2 min
```

- The same E2E runs on every dev/main deploy to the home server (`.github/workflows/deploy-home.yml` → `ops/home-deploy.sh`). For `main` it runs against a candidate container first and pawpong.kr is only switched if it passes, so a failure here blocks production.
- If you intentionally removed something a test relies on and the feature still works, fix the test in the same commit. When moving the change from `dev` to `main`, move that test fix too.
- A dev server left running for hours can serve stale server HTML (hydration mismatch on unchanged code). Restart it before trusting a failure.
