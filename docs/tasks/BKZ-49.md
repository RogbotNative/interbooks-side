# BKZ-49 — UI kit foundation: tokens, component pattern, galleries

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 1 |
| Estimate | 1–1.5 days (pre-agent sizing) |
| Waits for | 04 |
| Branch | `feat/bkz-49-ui-foundation` |
| Labels | `owner:mohith`, `area:ui` |

## Read first
- docs/PRODUCT.md §6 and DECISION-16
- The design canvas, page **"Designer's cut"**: https://claude.ai/code/artifact/02ec5cbe-f303-4001-a697-0f32d44b9003 (look and layout only; behaviour follows PRODUCT.md)
- docs/tasks/BKZ-06.md (Jaishree builds the remaining components on this foundation)
- docs/guides/beginner-handbook.md §7

## Paths you may change
- `packages/ui/**`
- `apps/admin/gallery.html`, `apps/admin/src/gallery/**`, `apps/admin/vite.config.ts`
- `apps/mobile/app/gallery.tsx`
- `packages/ui/package.json`, `apps/admin/package.json`, `apps/mobile/package.json` (only if the pattern needs a dependency)

## Scope
- **Tokens** from the canvas's Designer's cut (DECISION-16):
  - the core palette in PRODUCT §6, plus any other colours the screens use
  - a type scale using Literata (headings) and Hanken Grotesk (UI and body)
  - spacing, radii and borders measured from the screens
  - usable from Tailwind (admin) and from React Native styles (mobile)
- **Fonts:** load Literata and Hanken Grotesk on web (Google Fonts) and on mobile (Expo font packages), with system fallbacks.
- **Status colours:** the design's accents (amber, light green) cover Available, Reserved, Out and Damaged badges, each checked for contrast. Never amber text on cream.
- **Component pattern:** a web version and a native version per component, sharing one props type, for example `packages/ui/src/button/Button.tsx` and `Button.native.tsx`, plus `__tests__/`. Export everything from `packages/ui/src/index.ts`.
- **One finished reference component, `Button`:** primary and secondary variants, loading and disabled states, a tap target of at least 44 pt, and accessible names.
- **Galleries:**
  - an admin dev-only page (for example `gallery.html` → `src/gallery/`)
  - a mobile dev-only route `app/gallery.tsx`, hidden outside development builds
  - adding a component to a gallery is one import plus one block
- **`packages/ui/README.md`:** "How to add a component", the exact steps BKZ-06 follows. If the final layout differs from this card, update the steps in `docs/tasks/BKZ-06.md` to match.

## Acceptance criteria
- [ ] Every text/background token pair used for text meets 4.5:1 contrast, including the pairs in PRODUCT §6. A test checks it, with a negative case: amber on cream fails.
- [ ] Button matches the Designer's cut buttons (colours, type, radius); a screenshot sits next to the design in the PR.
- [ ] Button tests cover each state on web and native. Negative cases: a disabled or loading button does not fire `onPress` or `onClick`.
- [ ] Both galleries render the Button. The mobile gallery is not reachable in production builds.
- [ ] `packages/ui/README.md` steps are good enough for Jaishree to add a component without help.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- The other 13 components (BKZ-06, Jaishree).
- Anything not listed above. Note it under Follow-ups in the PR.
