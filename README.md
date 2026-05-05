# HostOp

A small multi-tenant SaaS that ingests reservation data from a mock PMS API,
stores it in Supabase, and surfaces a dashboard with revenue analytics, guest
and unit rollups, and optional AI summaries.

Built for the HostOp engineering trial.

## Features

- **Auth & tenancy** — Email/password via Supabase Auth; each user belongs to
  an organization. Row Level Security (RLS) scopes all data by org.
- **Dashboard** — KPIs (revenue, reservations, occupancy, ADR) for stays whose
  **check-in** falls in the selected date range; six-month revenue bar chart
  (by check-in month); reservations-by-channel chart; optional **Summarize
  period** (Claude) over the same range as the dashboard picker.
- **Reservations** — Filter by unit, status, and persisted date range
  (**created_at**, half-open interval). Table uses **Load more** pagination
  (accumulating pages), horizontal scroll, and **Sync reservations** (mock PMS).
- **Units & Guests** — Dedicated pages with search and **Load more**;
  rollups are served from `/api/units` and `/api/guests` for consistent
  server-side aggregation.
- **Date range** — Shared across dashboard and reservations; persisted in
  `localStorage` (`hostop:dateRange`). **Default:** first day of the current
  month through **today** (month-to-date).
- **Mobile** — Below the `md` breakpoint the fixed sidebar is replaced by a
  hamburger menu and temporary drawer with the same navigation.
- **HTTP** — Browser handlers use a shared **axios** client (`src/lib/http.ts`)
  for calls to Next.js route handlers.

## Stack

| Layer        | Choice                                                                 |
| ------------ | ---------------------------------------------------------------------- |
| Runtime      | Node.js 18+ (matches Next.js 14)                                        |
| Frontend     | Next.js 14 (App Router), React 18, TypeScript                          |
| UI           | Material UI v6 + Tailwind utilities, `colorPalette` tokens             |
| Charts       | Recharts                                                               |
| HTTP (app)   | Axios (`src/lib/http.ts`)                                              |
| Backend / DB | Supabase (Postgres, Auth, RLS) + Next.js Route Handlers                |
| AI (optional)| Anthropic SDK (`@anthropic-ai/sdk`); prompts + `AnthropicService` under `src/ai/` |
| Deployment   | Vercel                                                                 |

## Repository layout

```
src/
├── assets/                # colorPalette + MUI theme (no raw hex elsewhere).
├── components/            # Dumb primitives: Button, Dialog, KpiCard, Select…
├── composedComponents/    # Feature UI: tables, charts, AppShell, Topbar, …
├── contexts/              # Auth, org, units, reservations, date range, …
├── handlers/              # Client classes → Supabase and/or `/api/*`; return Models.
├── ai/
│   ├── prompts/           # Typed Prompt<T> definitions + transforms.
│   └── services/          # Server-only AI integrations (e.g. AnthropicService).
├── models/                # Reservation, Unit, DashboardMetrics, GuestSummary, …
├── lib/
│   ├── http.ts            # Shared axios instance + extractErrorMessage.
│   └── supabase/          # Browser + server clients, env helpers, DB types.
├── app/
│   ├── (app)/             # Authenticated shell: dashboard, reservations, units, guests.
│   └── api/               # Route handlers (sync, summarize, bootstrap, units, guests).
└── middleware.ts          # Session gate; public paths: /login, /signup, /auth/callback.
```

### Data flow

1. Pages read **context** (e.g. `useReservations()`).
2. Contexts load data via **handlers** (`ReservationHandler`, …).
3. Handlers query Supabase or `http.get/post('/api/...')` and map rows to **models**
   (`Reservation.fromRow`, …).
4. UI uses model getters (`formattedRevenue`, `statusLabel`, …), not raw JSON.

### Color tokens

All colors live in `src/assets/colorPalette.ts`. The MUI theme and Tailwind
config consume it. Do not scatter raw hex; use `colorPalette.*`.

### Dashboard metrics vs reservations list

| Surface | Date field | Interval |
| ------- | ---------- | -------- |
| Dashboard KPIs, channel chart, AI summary input | **check-in** | `[start, endExclusive)` |
| Reservations table | **created_at** | `>= start` and `< end + 1 day` (half-open on the upper bound) |

The **same** date range picker drives both; only the column and interval semantics differ.

## API routes (quick reference)

| Path | Method | Purpose |
| ---- | ------ | ------- |
| `/api/sync` | `POST` | Mock PMS pull (~50 posts), upsert reservations; may seed sample units. |
| `/api/bootstrap` | `POST` | Ensure `app_users` + org exist (self-heal after signup). |
| `/api/summarize` | `POST` | Body: `{ start, end }` ISO range → AI or deterministic fallback summary. |
| `/api/units` | `GET` | Query: `searchBy`, `limit`, `offset` → paginated `UnitStats` JSON. |
| `/api/guests` | `GET` | Query: `searchBy`, `limit`, `offset` → paginated `GuestSummary` JSON. |

All of the above expect a logged-in Supabase session (cookie); unauthenticated
calls receive `401` where applicable.

## Getting started

### 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a project (free tier is fine).
2. Open the **SQL editor**, paste and run
   [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql).
   This creates `organizations`, `app_users`, `units`, `reservations`, RLS, and
   a trigger on `auth.users` that provisions an org for each new signup.
3. **If you ever applied an older `0001` that allowed client `INSERT` on
   `app_users`**, run
   [`supabase/migrations/0002_drop_app_users_insert_policy.sql`](./supabase/migrations/0002_drop_app_users_insert_policy.sql)
   once so clients cannot attach themselves to arbitrary org rows.
4. **Users who signed up before the trigger existed** (auth row but no
   `app_users`): run
   [`supabase/migrations/0003_backfill_app_users.sql`](./supabase/migrations/0003_backfill_app_users.sql)
   for a bulk fix, or rely on `/api/bootstrap` on next sign-in for per-user
   self-healing.
5. Under **Authentication → Providers**, enable **Email**. For local dev,
   disabling **Confirm email** speeds up the signup → dashboard loop.

### 2. Configure environment variables

```bash
cp .env.local.example .env.local
```

| Variable | Required | Description |
| -------- | -------- | ----------- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Project URL (Settings → API). |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | `anon` `public` key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | `service_role` key — server-only; never expose to the client. Used by privileged routes (e.g. sync) while still scoping by org. |
| `ANTHROPIC_API_KEY` | No | Enables Claude for **Summarize period**. If unset, the API returns a deterministic local summary. Default model is pinned in `AnthropicService` (Sonnet-family snapshot). |

### 3. Install and run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), sign up, then use
**Sync reservations** on the Reservations page to load mock data.

## Scripts

```bash
npm run dev         # Next.js dev server
npm run build       # Production build
npm run start       # Serve production build
npm run lint        # ESLint (Next.js config)
npm run type-check  # tsc --noEmit
```

## Deploy to Vercel

1. Push the repository to GitHub (or another supported Git host).
2. Import the project in Vercel.
3. Add the same environment variables as in `.env.local` (Production and Preview
   as needed). Do **not** expose `SUPABASE_SERVICE_ROLE_KEY` to the browser —
   keep it server-side only (Vercel serverless functions already satisfy this).
4. Deploy. Vercel auto-detects Next.js; no extra framework config is required.

## Spec checklist

- [x] Email/password signup & login via Supabase Auth
- [x] Organization auto-created on signup; user linked via `app_users`
- [x] RLS — tables org-scoped via `current_org_id()` (and related policies)
- [x] Schema: `organizations`, `app_users`, `units`, `reservations`
- [x] **Sync reservations** → `POST /api/sync` (mock `jsonplaceholder` posts +
      deterministic local fallback; `MOCK_PMS_BASE_URL` constant)
- [x] ~50 reservation-shaped rows per sync; upsert on `(org_id, external_id)`
- [x] Batched upsert (10 rows) with 100 ms delay between batches
- [x] Sync feedback via Snackbar (counts / errors)
- [x] Dashboard KPIs for **selected date range** (check-in based)
- [x] Six-month revenue bar chart (Recharts; anchor = range “To” month)
- [x] Reservations table: unit / status / date filters; **Load more**; refetch after sync
- [x] Half-open **created_at** filter: `>= start` and `< end + 1 day`
- [x] Date range persisted in `localStorage`; default month-to-date (start of month → today)
- [x] Units and Guests pages with search + server-backed pagination
- [x] Bonus: **Summarize period** (dashboard range) → Claude with safe fallback

---

If something in this README drifts from the code, prefer the source of truth
in `src/` and `supabase/migrations/`.
