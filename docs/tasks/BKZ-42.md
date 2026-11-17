# BKZ-42 — Website download page

| Field | Value |
|---|---|
| Owner | **Jaishree** |
| Reviewer | Mohith |
| Week | 5 |
| Estimate | 1–2 days (pre-agent sizing) |
| Waits for | 41 |
| Branch | `feat/bkz-42-download-page` |
| Labels | `owner:jaishree`, `area:docs` |

## Read first
- docs/ARCHITECTURE.md §8

## Paths you may change
- `website/download/**`

## Scope
- Static page: Android download with checksum and illustrated install steps, iOS unlisted link, version history, help contact.

## Acceptance criteria
- [ ] Works on mobile browsers; no secrets; checksum matches the published APK.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.
