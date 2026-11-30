# BKZ-52 — Admin mock mode: every page on the contract's mocks, no API needed

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) |
| Week | 2 |
| Estimate | 0.5 day |
| Waits for | 14 (stacked on its PR until it merges) |
| Branch | `feat/bkz-52-admin-mock-mode` |
| Labels | `owner:mohith`, `area:admin` |

Asked for by Mohith on 2026-11-30, so client demos run with no API.

## Read first
- docs/roles/MOHITH.md
- `packages/api-client/mocks/index.ts` (the `handlers` this serves)

## Paths you may change
- `apps/admin/**`
- this card and its row in `docs/tasks/README.md`
- one line in `.prettierignore` (the generated worker) and one sentence in `docs/ONBOARDING.md` (where the mock switch lives)

## Scope
- A dev-only switch, `VITE_USE_MOCKS=true` (or `pnpm --filter admin dev:mock`), that serves every `/v1` call from the contract's MSW `handlers` through MSW's browser service worker.
- The generated `apps/admin/public/mockServiceWorker.js`, committed.
- Start-up in `main.tsx`: start the worker before rendering, through a dynamic import, so production builds never contain MSW or the mocks. `/v1` calls with no mock warn in the console; everything else (fonts, Vite) passes through.
- A "Mock data" badge in the shell header, so a demo never passes fake data off as real.

## Acceptance criteria
- [ ] `pnpm --filter admin dev:mock` works with no API running; the sidebar shows "API: ok".
- [ ] New handlers from BKZ-09 are picked up with no admin edits.
- [ ] A production build contains no MSW, mocks, faker or worker file, even with the flag set.
- [ ] The badge shows in mock mode only.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test && pnpm format:check` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Real sign-in (BKZ-10): the dev stub stays.
- `packages/api-client` and `packages/schemas` (BKZ-09 owns the contracts and mocks).
- Mobile mock mode (`EXPO_PUBLIC_USE_MOCKS`, BKZ-17).
- Any other change to the BKZ-14 shell. Note it under Follow-ups in the PR.
