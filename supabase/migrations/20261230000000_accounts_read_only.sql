-- A reader only reads their account row (account-db-live, 2026-12-30).
--
-- A hosted Supabase project grants everything on a new public table to the
-- API's roles, so granting select in the first migration left insert, update,
-- delete and truncate standing. Row-level security already refused the writes;
-- now the grants say the same. Every new table needs its own
-- "revoke all ... from anon, authenticated" before its grants: check:db fails
-- without it.
revoke all on public.accounts from anon, authenticated;
grant select on public.accounts to authenticated;
