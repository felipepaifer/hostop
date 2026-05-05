-- =============================================================================
-- HostOp - Initial schema with multi-tenant RLS
-- =============================================================================
-- Run this once in the Supabase SQL editor (or via `supabase db push`).
-- It creates: organizations, app_users (linked to auth.users), units, reservations.
-- All tables are scoped by org_id and locked down by RLS so each user only sees
-- data from their own organization.
-- =============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- organizations
-- ---------------------------------------------------------------------------
create table if not exists public.organizations (
    id          uuid primary key default gen_random_uuid(),
    name        text not null,
    created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- app_users  (1:1 with auth.users; we keep our own table to attach org_id)
-- ---------------------------------------------------------------------------
create table if not exists public.app_users (
    id          uuid primary key references auth.users(id) on delete cascade,
    org_id      uuid not null references public.organizations(id) on delete cascade,
    email       text not null,
    created_at  timestamptz not null default now()
);

create index if not exists app_users_org_id_idx on public.app_users(org_id);

-- ---------------------------------------------------------------------------
-- units
-- ---------------------------------------------------------------------------
create table if not exists public.units (
    id                  uuid primary key default gen_random_uuid(),
    org_id              uuid not null references public.organizations(id) on delete cascade,
    nickname            text not null,
    city                text not null,
    bedrooms            int  not null default 1,
    base_nightly_rate   numeric(10,2) not null default 0,
    created_at          timestamptz not null default now()
);

create index if not exists units_org_id_idx on public.units(org_id);

-- ---------------------------------------------------------------------------
-- reservations
-- ---------------------------------------------------------------------------
create type reservation_status as enum ('confirmed', 'pending', 'cancelled', 'completed');
create type reservation_channel as enum ('airbnb', 'booking', 'vrbo', 'direct', 'other');

create table if not exists public.reservations (
    id              uuid primary key default gen_random_uuid(),
    org_id          uuid not null references public.organizations(id) on delete cascade,
    unit_id         uuid not null references public.units(id) on delete cascade,
    external_id     text,
    guest_name      text not null,
    check_in        date not null,
    check_out       date not null,
    total_revenue   numeric(10,2) not null default 0,
    status          reservation_status not null default 'confirmed',
    channel         reservation_channel not null default 'direct',
    created_at      timestamptz not null default now(),
    updated_at      timestamptz not null default now(),
    constraint reservations_external_org_unique unique (org_id, external_id)
);

create index if not exists reservations_org_id_idx on public.reservations(org_id);
create index if not exists reservations_unit_id_idx on public.reservations(unit_id);
create index if not exists reservations_check_in_idx on public.reservations(check_in);
create index if not exists reservations_created_at_idx on public.reservations(created_at);

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists reservations_set_updated_at on public.reservations;
create trigger reservations_set_updated_at
    before update on public.reservations
    for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Enable RLS
-- ---------------------------------------------------------------------------
alter table public.organizations enable row level security;
alter table public.app_users     enable row level security;
alter table public.units         enable row level security;
alter table public.reservations  enable row level security;

-- ---------------------------------------------------------------------------
-- Helper: current user's org_id
-- ---------------------------------------------------------------------------
create or replace function public.current_org_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
    select org_id from public.app_users where id = auth.uid()
$$;

grant execute on function public.current_org_id() to authenticated;

-- ---------------------------------------------------------------------------
-- RLS policies
-- ---------------------------------------------------------------------------

-- organizations: a user can read their own org row only.
drop policy if exists "org_select_own" on public.organizations;
create policy "org_select_own" on public.organizations
    for select to authenticated
    using (id = public.current_org_id());

-- app_users: a user can read rows from their own org (so they can see teammates).
drop policy if exists "app_users_select_own_org" on public.app_users;
create policy "app_users_select_own_org" on public.app_users
    for select to authenticated
    using (org_id = public.current_org_id());

-- app_users rows are created ONLY by the auth trigger (handle_new_auth_user).
-- No INSERT policy for authenticated clients — prevents attaching uid() to an
-- arbitrary org_id if the trigger ever failed.

-- units: org-scoped CRUD
drop policy if exists "units_select_own_org" on public.units;
create policy "units_select_own_org" on public.units
    for select to authenticated
    using (org_id = public.current_org_id());

drop policy if exists "units_insert_own_org" on public.units;
create policy "units_insert_own_org" on public.units
    for insert to authenticated
    with check (org_id = public.current_org_id());

drop policy if exists "units_update_own_org" on public.units;
create policy "units_update_own_org" on public.units
    for update to authenticated
    using (org_id = public.current_org_id())
    with check (org_id = public.current_org_id());

drop policy if exists "units_delete_own_org" on public.units;
create policy "units_delete_own_org" on public.units
    for delete to authenticated
    using (org_id = public.current_org_id());

-- reservations: org-scoped CRUD
drop policy if exists "reservations_select_own_org" on public.reservations;
create policy "reservations_select_own_org" on public.reservations
    for select to authenticated
    using (org_id = public.current_org_id());

drop policy if exists "reservations_insert_own_org" on public.reservations;
create policy "reservations_insert_own_org" on public.reservations
    for insert to authenticated
    with check (org_id = public.current_org_id());

drop policy if exists "reservations_update_own_org" on public.reservations;
create policy "reservations_update_own_org" on public.reservations
    for update to authenticated
    using (org_id = public.current_org_id())
    with check (org_id = public.current_org_id());

drop policy if exists "reservations_delete_own_org" on public.reservations;
create policy "reservations_delete_own_org" on public.reservations
    for delete to authenticated
    using (org_id = public.current_org_id());

-- ---------------------------------------------------------------------------
-- Auto-bootstrap: when a new auth.users row is created, create an organization
-- and an app_users row for that user.  This means signup is just `signUp({...})`
-- on the client - no extra round trip needed.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    new_org_id uuid;
    org_name   text;
begin
    org_name := coalesce(
        nullif(new.raw_user_meta_data->>'organization_name', ''),
        split_part(new.email, '@', 1) || '''s workspace'
    );

    insert into public.organizations (name) values (org_name) returning id into new_org_id;

    insert into public.app_users (id, org_id, email)
    values (new.id, new_org_id, new.email);

    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_auth_user();
