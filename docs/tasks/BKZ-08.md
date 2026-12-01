# BKZ-08 — High-fidelity screens for admin, Customer and Delivery

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 1 |
| Estimate | 3–5 days (pre-agent sizing) |
| Waits for | 49 (tokens), 07 |
| Branch | `docs/bkz-08-screens` |
| Labels | `owner:mohith`, `area:docs` |

## Read first
- docs/PRODUCT.md §5–6 and DECISION-16
- The design canvas, page **"Designer's cut"**: https://claude.ai/code/artifact/02ec5cbe-f303-4001-a697-0f32d44b9003
- packages/ui

## Paths you may change
- `docs/screens/**`
- `apps/admin/src/prototype/**`
- `apps/mobile/app/(prototype)/**`

## Scope
- **Customer:** map every PRODUCT.md §5 Customer screen to its Designer's cut screen. Note where behaviour differs (DECISION-16): bag → bucket list, per-book Switch → monthly full-batch swap, live rider tracking → status timeline, push → inbox, design tabs → PRODUCT §5 tabs. Design the screens the canvas lacks (onboarding, account, inbox) in the same look.
- **Admin and Delivery:** derive every screen in PRODUCT.md §5 in the same visual language (the canvas has none).
- Coded prototypes (or Figma) of every screen, using the UI kit. Use the name InterBooks Café, never "Shelfie".
- Each screen notes its states: loading, empty, error, no permission.

## Acceptance criteria
- [ ] Client approves within 2 working days (gate M0).
- [ ] Every Jaishree screen task has its approved screen linked from its card.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
