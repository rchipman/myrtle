-- Idle accounts (account-idle-delete, 2026-12-20).
--
-- The privacy page promises: an account unused for 3 years gets a warning
-- email, and 30 days later it is deleted with everything it keeps, unless
-- the reader comes back first. A daily Vercel cron (src/app/api/account/idle)
-- calls the two functions below with the project's secret key and sends the
-- warnings through Resend; the browser can call neither.
--
-- "Unused" is generous: an account is active when it signs in, when its
-- session is refreshed (a signed-in reader who opens Myrtle), or when its
-- progress syncs, whichever came last.

alter table public.accounts add column idle_warned_at timestamptz;

-- When the account was last used.
create function myrtle_private.last_active(uid uuid)
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select greatest(
    a.created_at,
    u.last_sign_in_at,
    (select max(s.updated_at) from auth.sessions s where s.user_id = uid),
    (select p.updated_at from public.progress p where p.id = uid)
  )
  from public.accounts a
  join auth.users u on u.id = a.id
  where a.id = uid;
$$;

revoke all on function myrtle_private.last_active(uuid) from public, anon, authenticated;

-- Accounts idle 3 years and not yet warned since they were last used, as a
-- JSON list of {id, email}, oldest first, at most `max_count`. One with no
-- email can't be warned, so it isn't listed and is never deleted.
create function public.idle_accounts_to_warn(max_count integer)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'email', email)
    order by last_active), '[]'::jsonb)
  from (
    select x.id, x.email, x.last_active
    from (
      select a.id, u.email, a.idle_warned_at,
        myrtle_private.last_active(a.id) as last_active
      from public.accounts a
      join auth.users u on u.id = a.id
      where coalesce(u.email, '') <> ''
    ) x
    where x.last_active < now() - interval '3 years'
      and (x.idle_warned_at is null or x.idle_warned_at < x.last_active)
    order by x.last_active
    limit greatest(max_count, 0)
  ) due;
$$;

revoke all on function public.idle_accounts_to_warn(integer) from public, anon, authenticated;
grant execute on function public.idle_accounts_to_warn(integer) to service_role;

-- Records that the warning went out (after Resend took it).
create function public.mark_idle_warned(account uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  update public.accounts set idle_warned_at = now() where id = account
  returning true;
$$;

revoke all on function public.mark_idle_warned(uuid) from public, anon, authenticated;
grant execute on function public.mark_idle_warned(uuid) to service_role;

-- Deletes every account warned 30 or more days ago and not used since,
-- with everything it keeps (on delete cascade). Returns how many.
create function public.delete_idle_accounts()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  delete from auth.users u
  using public.accounts a
  where a.id = u.id
    and a.idle_warned_at <= now() - interval '30 days'
    and myrtle_private.last_active(a.id) < a.idle_warned_at
    and myrtle_private.last_active(a.id) < now() - interval '3 years';
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.delete_idle_accounts() from public, anon, authenticated;
grant execute on function public.delete_idle_accounts() to service_role;
