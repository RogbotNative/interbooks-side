# BKZ-06 — UI kit components (built on Mohith's foundation, BKZ-49)

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 1 |
| Estimate | 2.5–3 days (pre-agent sizing) |
| Waits for | 04, 49 |
| Branch | `feat/bkz-06-ui-kit` |
| Labels | `owner:collaborator`, `area:ui` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/PRODUCT.md §6 (the "Designer's cut" look, DECISION-16)
- The design canvas, page **"Designer's cut"**: https://claude.ai/code/artifact/02ec5cbe-f303-4001-a697-0f32d44b9003. Your components should look like the ones on those screens. If you can't open it, ask Mohith for access or a PDF.
- docs/roles/JAISHREE.md
- docs/guides/beginner-handbook.md §7–§9
- `packages/ui/README.md` and the `Button` folder (both created in BKZ-49)

## Paths you may change
- `packages/ui/src/**` (new component folders and the exports in `packages/ui/src/index.ts`; don't change tokens or Button without Mohith's OK)
- `apps/admin/src/gallery/**`
- `apps/mobile/app/gallery.tsx`

## Scope
- Mohith's BKZ-49 provides the tokens, the component pattern, a finished `Button`, and both gallery pages. You build the other components the same way, each in a web and a native version where needed: Input, Select, Checkbox, Card, ListItem, Badge, Tabs, Modal/Sheet, EmptyState, ErrorState, Skeleton, Toast, Avatar/Cover image.
- Add each one to both galleries.

## Acceptance criteria
- [ ] All text meets 4.5:1 contrast; tap targets ≥ 44 pt.
- [ ] Each component has loading/disabled states where relevant and a component test.
- [ ] No colour outside the tokens.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Tokens, the component pattern and Button (BKZ-49, Mohith).
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.

## For Jaishree: parts and steps

**Give your AI assistant** (handbook §14):
- `AGENTS.md` §5
- `docs/roles/JAISHREE.md`
- this card
- `docs/PRODUCT.md` §6
- `packages/ui/README.md`
- the token file and the whole `packages/ui/src/button/` folder (from BKZ-49)

> **⏸ Wait for Mohith before you start:**
> - **BKZ-49** merged: the tokens, the `Button` example, `packages/ui/README.md` and both gallery pages exist.
>
> Not sure whether it's done? Look at the BKZ-49 issue on GitHub (it closes when merged), or check that `packages/ui/README.md` exists after `git pull`. While you wait, see handbook §5, "When you have to wait for Mohith".

Each part is one PR. Name the branch `feat/bkz-06-ui-kit-p<number>`.

| Part | Components |
|---|---|
| 1 | Input, Checkbox, Select |
| 2 | Card, ListItem, Badge |
| 3 | EmptyState, ErrorState, Skeleton |
| 4 | Tabs, Modal/Sheet, Toast |
| 5 | Avatar/Cover image |

### Steps for each component
1. Read `packages/ui/README.md`. If its steps differ from these, **follow the README**.
2. Copy the folder `packages/ui/src/button/` to `packages/ui/src/<name>/` (for example `input/`), and rename the files and the component (`Button` → `Input`).
3. Change the props to what this component needs. For example, Input takes `label`, `value`, `onChangeText`, `error` and `disabled`.
4. Style it with **tokens only**: no colour codes like `#333` and no new font sizes. Keep tap targets at least 44 pt tall.
5. Give it an accessible name, so a screen reader can say what it is. For example, Input shows its `label` and links it to the field.
6. Write tests next to it in `__tests__/`, copying Button's tests:
   - it renders with its label
   - each state (disabled, loading or error where it applies)
   - one **negative** test, for example "a disabled Checkbox doesn't change when tapped"
7. Export it from `packages/ui/src/index.ts`.
8. Add it to both galleries (`apps/admin/src/gallery/`, `apps/mobile/app/gallery.tsx`): one import and one example block.
9. Run the checks in handbook §9. Look at the admin gallery in the browser and the mobile gallery in Expo Go.
10. Take screenshots of each component in both galleries for the PR.

**Done when:** all of the part's components are in both galleries, the tests pass, and no colour is used outside the tokens.
