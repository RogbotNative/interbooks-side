# InterBooks Café — Architecture & Conventions

## 1. Stack

| Layer | Choice |
|---|---|
| Monorepo | pnpm workspaces + Turborepo |
| Mobile | Expo (React Native), Expo Router, TanStack Query, expo-secure-store, expo-image, expo-camera, expo-sqlite (offline queue). EAS development builds (Expo Go can't run the payment SDK). |
| Admin web | React + Vite + TypeScript, TanStack Query + TanStack Table, React Hook Form + Zod, Tailwind + shadcn/ui primitives styled from `packages/ui` tokens (DECISION-02) |
| Backend | Node.js LTS, NestJS modular monolith, Prisma, Zod (nestjs-zod), OpenAPI generated from routes |
| Database | **Supabase Postgres** (Mumbai region) for dev, staging and prod; local via Supabase CLI (`supabase start`). Agents use only local and dev (DECISION-15). Prisma uses `DATABASE_URL` (pooled, port 6543, `?pgbouncer=true`) at runtime and `DIRECT_URL` (port 5432) for migrations (DECISION-14) |
| Jobs | pg-boss on the same Postgres (webhook retries, announcement fan-out, CSV import commit, nightly payment reconciliation) |
| Files | **Supabase Storage** behind a small `StorageService` interface (S3-compatible, so it can move later). Public bucket `media` (covers, banner) and `releases` (APKs); private bucket `private` (proof and inspection photos, CSV imports) served by signed URLs (10 min). Uploads via signed upload URLs issued by the API. |
| Payments | Razorpay Subscriptions (DECISION-03) |
| Auth | Email + password (argon2id) and mobile OTP (DLT-registered SMS provider); access token 15 min + rotating refresh token |
| Testing | Vitest (packages, admin) · Jest via `jest-expo` + React Native Testing Library (mobile units; Expo's supported runner) · Jest + Supertest + Testcontainers (API integration) · Playwright (admin E2E) · Maestro (mobile E2E) |
| CI/CD | GitHub Actions; EAS Build, Submit and Update |
| Monitoring | Sentry (api, admin, mobile), cloud logs |

## 2. Contract-first flow

```
prisma/schema.prisma ──▶ packages/schemas (Zod) ──▶ apps/api controllers (nestjs-zod)
                                   │                          │
                                   │                          ▼
                                   │                   OpenAPI document
                                   ▼                          │
                       forms in admin / mobile               ▼
                                              packages/api-client (generated hooks)
                                                   + mocks/ (MSW handlers)
```

1. Mohith adds or changes the Zod schema in `packages/schemas` and the route signature, then regenerates the client and mocks (`pnpm gen:client`).
2. That contract PR merges first.
3. Screens import types and hooks from `@bookz/api-client` and run against mocks until the real endpoint lands.
4. No app ever redefines a request or response type.

## 3. API conventions

| Topic | Convention |
|---|---|
| Base path | `/v1`; route groups `/admin/*`, `/customer/*`, `/agent/*`, `/auth/*`, `/webhooks/*` |
| Auth | `Authorization: Bearer <access>`; refresh at `POST /v1/auth/refresh`. Admin web keeps the refresh token in an httpOnly cookie; mobile keeps it in secure storage. |
| Roles | `@Roles('SUPER_ADMIN','STAFF')` guard on every controller method; a default-deny global guard |
| Errors | `{ "code": "BUCKET_LIST_LOCKED", "message": "…", "details"?: {…} }` with stable machine codes; never return stack traces |
| Pagination | Cursor-based: `?cursor=…&limit=…` → `{ items, nextCursor }` |
| Polling | `?updatedSince=<ISO>` on notifications and tasks |
| Idempotency | `Idempotency-Key` header required on payment start, task completion and proof upload |
| Money | Integer paise in every field named `*Paise` |
| Dates | ISO 8601 UTC in the API; displayed in IST |
| IDs | UUID v4 |

## 4. Backend modules (`apps/api/src/modules`)

auth · users (subscribers, staff, agents, addresses, consents) · catalogue (titles, copies, categories, tags, images, CSV import) · plans · subscriptions · payments (gateway adapter, webhooks, reconciliation) · bucket · batches (allocation, replenishment, inspection) · deliveries (tasks, slots, proofs) · notifications (inbox, announcements) · ads · reports (dashboard, exports) · audit · app-version.

Each module contains: `*.controller.ts`, `*.service.ts`, `*.repository.ts` (Prisma access only here), `*.module.ts`, `__tests__/`.

## 5. Mobile structure (`apps/mobile`)

```
app/
  (auth)/            login, otp, signup
  (customer)/        tabs: home, bucket, my-books, account; onboarding/, inbox/, checkout/
  (delivery)/        today, task/[id], proof/[id], inbox/
  update-required.tsx
src/
  features/<feature>/   hooks, components, screens
  lib/                  api, auth, storage, version-check, offline-queue
```

The role from the token decides the route group after login. An `AGENT` can never navigate into `(customer)`, and the reverse holds too.

## 6. Admin structure (`apps/admin`)

```
src/
  routes/            one folder per module (inventory, subscribers, plans, batches, …)
  components/        app-level composites built from packages/ui
  lib/               api, auth, permissions
```

## 7. Data model (core tables)

users · refresh_tokens · subscriber_profiles · addresses · consents · plans · subscriptions · payments · webhook_events (unique gateway event id) · titles · title_images · categories / title_categories · tags / title_tags · copies (code like `BKZ-000123`, status, condition grade) · bucket_lists · bucket_list_items · batches (partial unique index: one open batch per subscriber) · batch_items · replenishment_requests (unique subscriber + billing period) · slots · delivery_tasks · proofs · notifications · announcements · ad_banners · settings · audit_log · deletion_requests · app_versions.

## 8. Distribution (website-based)

- **Android:** a signed APK hosted on the business website (CDN) with a SHA-256 checksum and an install guide. The Delivery persona uses the same APK through a private link.
- **iOS:** an unlisted App Store link on the website; TestFlight for UAT.
- `GET /v1/app-version` returns `{ latest, minimumSupported, downloadUrl }`. The app blocks versions below the minimum.
- The Android signing key lives in a vault with an offline backup. Only Mohith has access.

## 9. Environments

| Env | Database | Payments | Who deploys |
|---|---|---|---|
| local | Supabase CLI (`supabase start`, needs Docker) + seed | Razorpay test keys | each developer |
| dev (cloud) | Shared Supabase dev project, ref `lboydcdifwywyhuntoqp` (Mumbai) | Razorpay test keys | Mohith's agent, via Prisma migrations only |
| staging | Supabase project `bookz-staging` (Mumbai) | Razorpay test mode | CI on merge to `main` |
| production | Supabase project `bookz-prod` (Mumbai, paid plan) | Razorpay live mode | Mohith, manual approval |

Agents use **local and dev only**, never staging or production (AGENTS.md §5 rule 10, DECISION-15). Connection lines for dev live only in the `.env` file in the project root; the API finds it from any checkout, git worktrees included.

## 10. Supabase rules (DECISION-14)

- Only the NestJS API talks to Supabase. The mobile app and admin never use `supabase-js`, the anon key or the service-role key.
- **Enable Row Level Security on every table with no policies**, or turn off the Data API, so Supabase's auto-generated REST API can't expose tables. Our API connects as the database owner through Prisma and is unaffected.
- The service-role key and database passwords live only in server-side secrets, never in an `EXPO_PUBLIC_*` or `VITE_*` variable.
- Supabase Auth is not used: auth, OTP, roles and tokens stay in our API as designed.
- Migrations: Prisma only (`prisma migrate`), never the Supabase dashboard's table editor, so schema history stays in git.
