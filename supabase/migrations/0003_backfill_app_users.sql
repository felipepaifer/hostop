-- =============================================================================
-- HostOp - 0003 - backfill missing app_users / organizations
-- =============================================================================
-- If a user signed up BEFORE the `handle_new_auth_user` trigger from 0001 was
-- installed, their `auth.users` row exists but they have no matching
-- `app_users` row. That makes `public.current_org_id()` return NULL and the
-- RLS policies hide every row from them — the app sees "No organization
-- found for user." for every request.
--
-- This migration walks every `auth.users` row that does NOT yet have an
-- `app_users` row and creates an organization + app_users entry for it,
-- using the same logic as the trigger.
--
-- Safe to re-run: it only touches users that don't already have a row.
-- =============================================================================

do $$
declare
    auth_user record;
    new_org_id uuid;
    org_name text;
begin
    for auth_user in
        select u.id, u.email, u.raw_user_meta_data
        from auth.users u
        left join public.app_users a on a.id = u.id
        where a.id is null
    loop
        org_name := coalesce(
            nullif(auth_user.raw_user_meta_data->>'organization_name', ''),
            split_part(auth_user.email, '@', 1) || '''s workspace'
        );

        insert into public.organizations (name)
        values (org_name)
        returning id into new_org_id;

        insert into public.app_users (id, org_id, email)
        values (auth_user.id, new_org_id, auth_user.email);
    end loop;
end;
$$;
