-- What a Supabase project gives every database, as far as Myrtle's
-- migrations use it, for running them in PGlite with no Docker
-- (account-sync): the extensions schema with pgcrypto, the anon and
-- authenticated roles, auth.users and auth.uid() (read from the
-- request.jwt.claim.sub setting, as Supabase's does), and Vault.
-- Never applied to a real project: Supabase has all of this already.
create schema extensions;
create extension pgcrypto schema extensions;
create role anon nologin;
create role authenticated nologin;
create role service_role nologin;
grant usage on schema public to anon, authenticated, service_role;
-- A hosted project hands the API's roles everything made in public, so a
-- migration must take back what it doesn't mean to give.
alter default privileges in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant execute on functions to anon, authenticated, service_role;
create schema auth;
grant usage on schema auth to anon, authenticated;
-- The columns of Supabase's auth.users and auth.sessions that the idle
-- sweep reads (account-idle-delete).
create table auth.users (
  id uuid primary key,
  email text,
  last_sign_in_at timestamptz
);
create table auth.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  updated_at timestamptz
);
-- Supabase's own index (sessions_user_id_idx): without it Delete my account's
-- cascade scans every session and check:db fails.
create index sessions_user_id_idx on auth.sessions (user_id);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant execute on function auth.uid() to anon, authenticated;
create schema vault;
create table vault.secrets (name text unique, secret text not null);
create view vault.decrypted_secrets as
  select name, secret as decrypted_secret from vault.secrets;
create function vault.create_secret(s text, n text, d text default '')
returns uuid language sql as $$
  insert into vault.secrets (name, secret) values (n, s);
  select gen_random_uuid();
$$;
