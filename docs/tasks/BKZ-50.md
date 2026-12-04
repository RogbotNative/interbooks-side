# BKZ-50 — Admin image upload widget (title images, inspection photos)

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 2 |
| Estimate | 1–1.5 days (pre-agent sizing) |
| Waits for | 09 contract, 14 |
| Branch | `feat/bkz-50-image-upload` |
| Labels | `owner:mohith`, `area:admin` |

> **Taken back by Mohith on 2026-12-04**, after the handover, so his agents could build it on mock data straight away (see `AGENTS.md` §10). The collaborator doesn't take this card. Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/ARCHITECTURE.md §1 (Files row: signed upload URLs issued by the API) and §10
- docs/tasks/BKZ-15.md and docs/tasks/BKZ-28.md (the screens that use this widget)

## Paths you may change
- `apps/admin/src/components/image-upload/**`

## Scope
- An `ImageUpload` component and a `useImageUpload` hook. They ask the API for a signed upload URL (from the BKZ-09 contract), upload the file to that URL, show progress, and return the stored file key to the form.
- Checks file type and size before uploading, with friendly errors. Failed uploads offer a retry.
- Drop-in props for both uses:
  - multiple images with reordering, for title images (BKZ-15)
  - one optional photo, for return inspection (BKZ-28)
- A short usage note at the top of the component, so Jaishree's screens only pass props.

## Acceptance criteria
- [ ] Wrong file type and oversized files are rejected before upload (negative tests).
- [ ] A failed upload shows an error and a retry, and never saves a broken key.
- [ ] No Supabase keys or URLs live in the client: uploads only go to URLs issued by our API (DECISION-14).
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- The inventory and inspection screens themselves (BKZ-15, BKZ-28).
- Mobile uploads (proof of delivery is part of BKZ-32).
- Anything not listed above. Note it under Follow-ups in the PR.
