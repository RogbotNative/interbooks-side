# BKZ-19 — Customer catalogue: home, categories, search, detail

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 2 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | 12, 17 |
| Branch | `feat/bkz-19-catalogue-ui` |
| Labels | `owner:collaborator`, `area:mobile` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/PRODUCT.md §5–6

## Paths you may change
- `apps/mobile/app/(customer)/(tabs)/home/**`
- `apps/mobile/src/features/catalogue/**`

## Scope
- Home with ad slot placeholder, category rows, new arrivals; search with debounce; filters; detail with swipeable gallery and availability.

## Acceptance criteria
- [ ] Covers load from CDN variants with placeholders; lists paginate.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
