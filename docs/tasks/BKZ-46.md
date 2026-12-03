# BKZ-46 — Device testing and defect fixes (Jaishree's share)

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 6 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | 41 |
| Branch | `fix/bkz-46-uat-jaishree` |
| Labels | `owner:collaborator`, `area:mobile` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- Device matrix in the roadmap

## Paths you may change
- `apps/admin/src/routes/** (her screens)`
- `apps/mobile/** (her features)`
- `docs/guides/device-test-report.md`

## Scope
- Test on minimum iOS, current iOS, small-screen iPhone, Android 8 low-end, current mid-range Android; fix defects in her own screens; log others for Mohith.

## Acceptance criteria
- [ ] Device test results recorded in the test report.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.

## For Jaishree: parts and steps

> **⏸ Wait for Mohith before you start:**
> - **BKZ-41** done: Mohith sends you the preview **APK link** (Android) and a **TestFlight invite** (iPhone).
> - A test login for each role (subscriber, agent, staff), using test accounts only and sent privately.
>
> Not sure whether something is done? Look at its GitHub issue (it closes when the work is merged), or ask Mohith. While you wait, see handbook §5, "When you have to wait for Mohith".

**Give your AI assistant** (handbook §14): this card, the screen checklist in `docs/roles/JAISHREE.md`, and the card of the screen you're fixing. Never paste login details.

Branch for the report: `fix/bkz-46-uat-jaishree-report`. Branch for each fix: `fix/bkz-46-uat-jaishree-p<number>`.

### Part 1 — Test every one of your screens on every device
1. Devices (DECISION-04):
   - the minimum iOS (16.4)
   - a current iPhone
   - a small-screen iPhone (SE size)
   - a low-end Android 8 phone
   - a current mid-range Android
   Borrow phones if needed, and note each model.
2. Create `docs/guides/device-test-report.md`, with a table of screen × device × result (pass or fail) and a note.
3. For every screen you built, check:
   - each state (loading, empty, error, success)
   - large text: turn on the phone's biggest font size
   - tap targets
   - nothing cut off
   - the keyboard doesn't hide input fields
4. Log every defect as a GitHub issue titled `Defect: <screen> — <what's wrong>`, with the device, the steps and a screenshot (fake data only).

**Done when:** the report covers every one of your screens on every device. Open it as a docs PR.

### Part 2 — Fix your defects
1. For defects in **your own** screens, make one small PR per fix, with a test that would have caught it.
2. For defects in screens you didn't build, assign the issue to Mohith. Don't fix those yourself.

**Done when:** every defect in your screens is fixed or agreed with Mohith, and the report is updated.
