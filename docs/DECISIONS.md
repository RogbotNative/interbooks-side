# Bookz — Decision Log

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
| DECISION-15 | Which databases agents may use | Decided | **Local stack** (`pnpm db:up`) and the shared **cloud dev project**, ref `lboydcdifwywyhuntoqp` (Mumbai), for Mohith's agent and for Jaishree (and any AI helping her). Never staging or production. On dev: schema changes only via Prisma migrations from Mohith's agent; destructive commands only with Mohith's OK; Jaishree only runs the API; CI and tests never use it. | Connection lines live only in `apps/api/.env` (gitignored, unreadable by agents) and are shared privately. Rules in AGENTS.md §5 rule 10 |

## Change history

| Date | ID | Change | By |
|---|---|---|---|
| 2026-11-17 | all | Log created with the defaults from the roadmap | Mohith |
| 2026-11-17 | DECISION-14 | Supabase chosen for database and storage | Mohith |
| 2026-11-18 | DECISION-15 | Agents may use the cloud dev project as well as the local stack; AGENTS.md rule 10 amended. Reason: shared, always-on dev database for both developers | Mohith |
