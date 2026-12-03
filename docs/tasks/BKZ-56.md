# BKZ-56 — Admin data previews on the placeholder pages

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) |
| Week | 2 |
| Estimate | 1 day |
| Waits for | 09 (stacked on its PRs until they merge), 52, 55 |
| Branch | `feat/bkz-56-admin-data-previews` |
| Labels | `owner:mohith`, `area:admin` |

Asked for by Mohith on 2026-12-01: the client demo needs data on every admin page before the screens' own cards are built.

## Read first
- `apps/admin/src/routes/README.md` (how sections work)
- `apps/admin/src/components/shell/placeholder.tsx`
- docs/PRODUCT.md §2 (Staff never sees revenue or payments)

## Paths you may change
- `apps/admin/src/components/preview/**` (new) and `apps/admin/src/components/shell/{placeholder,PlaceholderPage}.tsx`
- `apps/admin/src/routes/*/route.tsx` (only to pass a preview) and a new `Preview.tsx` in each section
- `apps/admin/src/routes/README.md` and tests under `apps/admin/src/**/__tests__/`
- this card and its row in `docs/tasks/README.md`

## Scope
- Under each placeholder, show the section's demo data **read-only**: a plain table, or count tiles on the dashboard. It's labelled as a preview that names the card that builds the real page.
- **No** buttons, forms, filters, sorting, paging or detail pages. Those belong to the section's own card: BKZ-15, 16, 21, 27, 28, 30, 35, 36, 38 or 50.
- Data comes only from the generated `@bookz/api-client` hooks. In mock mode that's the demo data.
- **Staff never sees money** (PRODUCT.md §2). The dashboard shows revenue and failed payments only to Super Admins. The audit preview never shows an entry's `before` or `after`. Payments and plans stay Super-Admin-only pages.
- When a section's card replaces its placeholder, it deletes that section's `Preview.tsx` too.

## Acceptance criteria
- [ ] In `pnpm --filter admin dev:mock`, every section except Exports shows its demo data under the placeholder; Exports, which is CSV downloads, stays as it is.
- [ ] Each preview has loading, error and empty states.
- [ ] Signed in as Staff, the dashboard shows no revenue and no failed-payment count, even when the API returns them. A Super Admin sees both.
- [ ] Money shows as rupees from integer paise; dates show in IST.
- [ ] Tables have captions and column headers, and meet the 4.5:1 contrast rule.
- [ ] `pnpm typecheck && pnpm lint && pnpm test && pnpm format:check` pass.

## Out of scope
- Every real screen and its actions (the cards above).
- The UI kit's table component (BKZ-06). The previews use a plain table and a `TODO(BKZ-06)`.
