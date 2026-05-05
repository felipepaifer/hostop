# HostOp

A small multi-tenant SaaS that ingests reservation data from a mock PMS API,
stores it in Supabase, and shows a dashboard with revenue analytics.

Built for the HostOp engineering trial.

## Stack

| Layer        | Choice                                                            |
| ------------ | ----------------------------------------------------------------- |
| Frontend     | Next.js 14 (App Router), React 18, TypeScript                     |
| UI           | Material UI v6 + Tailwind utilities, custom color-palette tokens  |
| Charts       | Recharts                                                          |
| Backend / DB | Supabase (Postgres, Auth, RLS) + Next.js Route Handlers           |
| Deployment   | Vercel                                                            |

## Architecture (the rules)

This codebase is intentionally OOP-first to keep the UI declarative.

```
src/
├── assets/                # colorPalette tokens + MUI theme. NO raw colors anywhere else.
├── components/            # Base, dumb UI components (Button, Dialog, KpiCard...).
├── composedComponents/    # Compositions WITH business logic
│                          # (LoginForm, SyncReservationsButton, ReservationsTable...).
├── contexts/              # One Context per entity (e.g. ReservationsContext exposes
│                          # `reservations` + `setReservations`). Pages consume context.
├── handlers/              # Static-method classes that talk to OUR backend (Supabase).
│                          # ReservationHandler, UnitHandler, AuthHandler, ...
│                          # Every handler returns instances of MODELS, not raw rows.
├── services/              # Static-method classes that talk to THIRD-PARTY APIs
│                          # (e.g. AnthropicService). Server-only; SDK-backed.
├── ai/
│   └── prompts/           # Typed `Prompt<TInput>` objects (system + build()).
│                          # Pure, side-effect-free, reusable from any service.
├── models/                # OOP models: Reservation, Unit, Organization, User,
│                          # DashboardMetrics. Pages access data via getters/methods,
│                          # never via dot-notation on raw JSON.
├── lib/supabase/          # Browser + server Supabase clients, env helpers, types.
├── app/                   # Next.js App Router routes & API route handlers.
└── middleware.ts          # Auth gate; redirects unauthenticated traffic to /login.
```

### Data flow

1. **Page** (Server or Client Component) renders.
2. It reads from a **Context** (e.g. `useReservations()`).
3. The Context boots up by calling a **Handler** (`ReservationHandler.listAll()`).
4. The Handler talks to Supabase, then maps every row into a **Model** instance
   (`Reservation.fromRow(row)`).
5. The page renders by calling getters on those instances:
   `reservation.formattedRevenue`, `reservation.statusLabel`, etc.

This means components never reach into raw rows or stringly-typed shapes.

### Color tokens

All colors live in `src/assets/colorPalette.ts`. The MUI theme (`src/assets/theme.ts`)
and Tailwind config consume the palette so a designer can rebrand the entire app
in one file. `// bgcolor: "#fff"` is forbidden; use `colorPalette.surface.card`.

### Dashboard metrics vs reservations filters

- **KPIs & monthly chart** use **check-in date**: revenue, occupancy, and ADR follow stays whose
  check-in falls in the dashboard date range (shared UI picker).
- **Reservations page table** uses **created_at** with the same persisted date range and the
  half-open contract (`>= start`, `< end + 1 day`).

If you previously applied an older migration that included `app_users_insert_self`, run
[`supabase/migrations/0002_drop_app_users_insert_policy.sql`](./supabase/migrations/0002_drop_app_users_insert_policy.sql)
once so clients cannot attach themselves to arbitrary org rows.

## Getting started

### 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com), create a project (free tier is fine).
2. Open the **SQL editor** and paste the contents of
   [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql), then run it.
   This creates the `organizations`, `app_users`, `units`, `reservations` tables,
   sets up RLS policies, and installs an `auth.users` trigger that auto-creates
   an organization for every new sign-up. If you previously applied an older
   `0001` that allowed `INSERT` on `app_users` from the client, also run
   [`supabase/migrations/0002_drop_app_users_insert_policy.sql`](./supabase/migrations/0002_drop_app_users_insert_policy.sql)
   once. If you have users that signed up **before** installing the trigger
   (so they have an `auth.users` row but no `app_users` row), run
   [`supabase/migrations/0003_backfill_app_users.sql`](./supabase/migrations/0003_backfill_app_users.sql)
   to retroactively create an organization for each of them. The app also
   self-heals on next sign-in via `/api/bootstrap`, so this is only needed
   if you want to fix everyone in bulk.
3. In **Authentication → Providers**, make sure **Email** is enabled. For local
   testing it's convenient to disable "Confirm email" so the signup flow
   immediately drops you into the dashboard.

### 2. Configure env vars

Copy the example file and fill it in:

```bash
cp .env.local.example .env.local
```

Required:

- `NEXT_PUBLIC_SUPABASE_URL` — from Supabase project settings → API → Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — from Supabase project settings → API → `anon` `public`
- `SUPABASE_SERVICE_ROLE_KEY` — from Supabase project settings → API → `service_role`

Optional (bonus):

- `ANTHROPIC_API_KEY` — enables the "Summarize this month" Claude integration.
  Without it, the button still works and returns a deterministic local summary.

### 3. Install + run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), create an account, and you'll
land on the dashboard. Click **Sync reservations** to load ~50 fake reservations.

## Spec checklist

- [x] Email/password signup & login via Supabase Auth
- [x] Organization auto-created on signup; user is linked via `app_users`
- [x] RLS policies — every table is org-scoped via `current_org_id()`
- [x] `organizations`, `users` (`app_users`), `units`, `reservations` tables
- [x] **Sync Reservations** button hits `/api/sync` (route handler)
- [x] ~50 fake reservations from `jsonplaceholder.typicode.com/posts`
      (with a deterministic local fallback if the network fails)
- [x] Upserts with `(org_id, external_id)` so re-syncing is idempotent
- [x] 100ms delay between batches of 10 to simulate rate limiting
- [x] Loading → success/error toast with the synced count
- [x] Dashboard KPIs: total revenue, total reservations, occupancy, ADR — all current month
- [x] 6-month revenue bar chart (Recharts)
- [x] Reservations table with unit / status / date-range filters and 20-per-page pagination
- [x] Half-open date range contract: `created_at >= start AND created_at < (end + 1 day)`
- [x] Date range persisted to `localStorage`, survives tab/page switches
- [x] Bonus: "Summarize this month" → Claude (with safe fallback)

## Deploy to Vercel

1. Push this repo to GitHub.
2. Import the repo into Vercel.
3. Add the same env vars from `.env.local` to the Vercel project's
   "Environment Variables" panel (Production + Preview).
4. Deploy. Vercel auto-detects Next.js — no extra config needed.

## Scripts

```bash
npm run dev         # local dev server
npm run build       # production build
npm run start       # serve the built app
npm run lint        # eslint
npm run type-check  # tsc --noEmit
```
