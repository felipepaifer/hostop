-- Remove permissive app_users INSERT if migration 0001 was applied before the fix.
-- Safe to run multiple times.
drop policy if exists "app_users_insert_self" on public.app_users;
