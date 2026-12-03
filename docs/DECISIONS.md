# InterBooks Café — Decision Log

Agents: build to the **Current value** column. If a decision is still **Pending**, build to the default but keep the code easy to change, and never hard-code a business number outside config. Only Mohith edits this file. Every change gets a date and a reason.

| ID | Decision | Status | Current value | Notes |
|---|---|---|---|---|
| DECISION-01 | One app binary or two for the Customer and Delivery personas | Pending (default adopted) | **One binary**, role-based routing | Website distribution: one APK, one unlisted iOS link, one update channel |
| DECISION-02 | Admin on React Native Web or plain React | Pending (default adopted) | **React + Vite**, sharing schemas, api-client and tokens | Admin is dense tables, filters and CSV flows |
| DECISION-03 | Razorpay or Stripe | Pending (default adopted) | **Razorpay Subscriptions** | Stripe accepts new Indian businesses by invite only |
| DECISION-04 | Minimum iOS version | Pending (default adopted) | **iOS 16.4+**, Android 8+ | Current Expo SDKs require iOS 16.4+ |
| DECISION-05 | Books still out when a subscription is cancelled or halted | Pending | Final pickup task is created; deposit held until inspection | Client policy needed for unreturned books |
| DECISION-06 | Swap rule | Pending (default adopted) | Full batch, at most once per billing month | |
| DECISION-07 | Refundable deposit / damage fee | Pending (default adopted) | Optional deposit per plan, charged as an upfront add-on with the first payment; damage charged through the gateway dashboard | |
| DECISION-08 | Outright book sales | Pending (default adopted) | Not in scope | |
| DECISION-09 | Ad slot content | Pending (default adopted) | Client's own promotions only, no ad network | |
| DECISION-10 | Monthly plan fees | Pending | Configurable per plan | Above ₹15,000 a month, UPI AutoPay renewals need customer approval each time |
| DECISION-11 | Android signing key custody | Pending | Mohith, in a vault; client holds a sealed backup | |
| DECISION-12 | Minimum supported app version policy | Pending (default adopted) | Block versions older than the last two releases | |
| DECISION-13 | OTP SMS and password-reset email providers | Pending | MSG91 (DLT-registered) + Amazon SES or equivalent | Client registers DLT sender ID and templates |
| DECISION-14 | Database and storage provider | Decided (for now) | **Supabase**: Postgres (Mumbai region) via Prisma; Supabase Storage for files. Auth stays in our NestJS API (Supabase Auth not used). Apps never talk to Supabase directly; only the API does. | May move later on client request; Prisma + an S3-compatible storage adapter keep that move cheap |
| DECISION-15 | Which databases agents may use | Decided | **Local stack** (`pnpm db:up`) and the shared **cloud dev project**, ref `lboydcdifwywyhuntoqp` (Mumbai), for Mohith's agent and for Jaishree (and any AI helping her). Never staging or production. On dev: schema changes only via Prisma migrations from Mohith's agent; destructive commands only with Mohith's OK; Jaishree only runs the API; CI and tests never use it. | Connection lines live only in the `.env` file in the project root (gitignored, unreadable by agents; moved from `apps/api/.env` on 2026-12-03) and are shared privately. Rules in AGENTS.md §5 rule 10 |
| DECISION-16 | Visual design | Decided | The **"Designer's cut"** page of the design canvas (https://claude.ai/code/artifact/02ec5cbe-f303-4001-a697-0f32d44b9003). Customer screens follow its look and layout; admin and Delivery screens are derived in the same visual language. The app is called **InterBooks Café** everywhere (DECISION-17), never "Shelfie". The design is a **look and layout reference only**: behaviour follows PRODUCT.md. Bag and per-book orders → bucket list (BR-02). Per-book "Switch" after 48 h → full-batch swap at most once a month (BR-05, DECISION-06). 30-minute delivery and live rider tracking → status timeline, no live GPS (§7). Push notification → in-app inbox (hard rule 7). Design tabs → the PRODUCT §5 tabs plus the bell. Prices and plan names on the mockups → placeholders (DECISION-10). | Functionality changes with the client; the look doesn't. Palette, type and contrast rules in PRODUCT.md §6; full tokens from BKZ-49 |
| DECISION-17 | Product name | Decided | **InterBooks Café** (capital B, accented é) on every screen, title and doc. `bookz` stays the code name in identifiers: `@bookz/*` packages, `BKZ-xx` task numbers, `BKZ-000123` copy codes, the `Bookz-Online` repo and the app's `bookz` slug and scheme | Screens read it from `BRAND_NAME` in `@bookz/ui`. Real web domain and project names come with BKZ-41 |

## Change history

| Date | ID | Change | By |
|---|---|---|---|
| 2026-11-17 | all | Log created with the defaults from the roadmap | Mohith |
| 2026-11-17 | DECISION-14 | Supabase chosen for database and storage | Mohith |
| 2026-11-18 | DECISION-15 | Agents may use the cloud dev project as well as the local stack; AGENTS.md rule 10 amended. Reason: shared, always-on dev database for both developers | Mohith |
| 2026-11-18 | DECISION-16 | Visual design set to the canvas's "Designer's cut" (replaces the earlier monochrome rule in PRODUCT.md §6); design is look-only, behaviour stays in PRODUCT.md; name Bookz. Reason: Mohith's design shared; functionality keeps changing with the client | Mohith |
| 2026-12-01 | DECISION-17 | Product renamed from Bookz to InterBooks Café (BKZ-55). Reason: Mohith confirmed it is the application's name | Mohith |
| 2026-12-03 | DECISION-15 | Local connection lines moved from `apps/api/.env` to the `.env` in the project root; the API looks upward for it, so git worktrees use the same file. Reason: one place Mohith can find, for every checkout | Mohith |
