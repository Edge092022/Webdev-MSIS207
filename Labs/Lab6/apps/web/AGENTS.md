# AGENTS.md – apps/web

Inherits [../../AGENTS.md](../../AGENTS.md). Rules here apply only to the React client.

## Stack

React 19 (`createRoot`), TypeScript strict, Vite 8, Zod 4, Firebase modular SDK, pusher-js 8.

## Commands

- `npm run typecheck`: app code and the Playwright specs (`tsconfig.e2e.json`)
- `npm test`: Vitest unit tests in `src/**/*.test.ts`
- `npm run test:e2e`: Playwright against `vite preview`. The API is mocked with `page.route` in `e2e/fixtures.ts`, so no backend is needed. Locally, without Playwright's browser, set `PW_CHROMIUM_PATH` to an installed Chrome.

## Rules

- Derived state is computed during render. Never `setState` synchronously inside `useEffect` (ESLint `react-hooks/set-state-in-effect`). `useEffect` is only for external systems: Pusher, `fetch` with `AbortController`, the native `<dialog>`.
- Validate every response and realtime payload with the schemas in `src/types/post.ts`.
- Lists use `key={item._id}`, never the index.
- Interactive elements are real `<button>`/`<a>` with an accessible name. A toggle uses `aria-pressed`. The axe check in `e2e/feed.spec.ts` must stay at 0 serious/critical violations.
- Files go straight to R2/S3 with a presigned URL (`src/lib/upload.ts`). Never send media through the API, never set `Content-Type: multipart/form-data` by hand.
- No `console.log` in UI code.
