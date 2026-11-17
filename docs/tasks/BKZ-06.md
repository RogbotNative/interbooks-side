# BKZ-06 — UI kit: monochrome tokens and base components

| Field | Value |
|---|---|
| Owner | **Jaishree** |
| Reviewer | Mohith |
| Week | 1 |
| Estimate | 3–4 days (pre-agent sizing) |
| Waits for | 04 |
| Branch | `feat/bkz-06-ui-kit` |
| Labels | `owner:jaishree`, `area:ui` |

## Read first
- docs/PRODUCT.md §6
- docs/roles/JAISHREE.md

## Paths you may change
- `packages/ui/**`

## Scope
- Tokens: black, white, two greys, one muted status accent; one type family, three sizes; spacing scale.
- Components (web + native variants where needed): Button, Input, Select, Checkbox, Card, ListItem, Badge, Tabs, Modal/Sheet, EmptyState, ErrorState, Skeleton, Toast, Avatar/Cover image.
- A simple gallery page in admin and a screen in mobile to preview them.

## Acceptance criteria
- [ ] All text meets 4.5:1 contrast; tap targets ≥ 44 pt.
- [ ] Each component has loading/disabled states where relevant and a snapshot or component test.
- [ ] No colour outside the tokens.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.
