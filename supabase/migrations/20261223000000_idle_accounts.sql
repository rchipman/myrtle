-- Idle accounts (account-idle-delete, 2026-12-20).
--
-- The privacy page promises: an account unused for 3 years gets a warning
-- email, and 30 days later it is deleted with everything it keeps, unless
-- the reader comes back first. A daily Vercel cron (src/app/api/account/idle)
-- calls the functions below with the project's secret key and sends the
-- warnings through Resend; the browser can call none of them.
--
-- "Unused" is generous: an account is active when it signs in, when its
-- session is refreshed (a signed-in reader who opens Myrtle), or when its
-- progress syncs, whichever came last.

-- When the warning went out, and when a send was last tried (a failed one
-- moves the account to the back of the queue, so a dead address can't hold
-- up everyone after it).
alter table public.accounts add column idle_warned_at timestamptz;
alter table public.accounts add column idle_warn_tried_at timestamptz;

-- Supabase deletes a session when its reader signs out, taking its last
-- refresh with it; this keeps that time on the account.
alter table public.accounts add column last_session_at timestamptz;

create function myrtle_private.keep_session_time()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.accounts
    set last_session_at = greatest(last_session_at, old.updated_at)
    where id = old.user_id;
  return old;
end;
$$;

revoke all on function myrtle_private.keep_session_time() from public, anon, authenticated;

create trigger on_auth_session_deleted
  after delete on auth.sessions
  for each row execute function myrtle_private.keep_session_time();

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
    a.last_session_at,
    u.last_sign_in_at,
    (select max(s.updated_at) from auth.sessions s where s.user_id = uid),
    (select p.updated_at from public.progress p where p.id = uid)
  )
  from public.accounts a
  join auth.users u on u.id = a.id
  where a.id = uid;
$$;

revoke all on function myrtle_private.last_active(uuid) from public, anon, authenticated;

-- Is this account idle 3 years and not warned since it was last used?
create function myrtle_private.idle_unwarned(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select myrtle_private.last_active(a.id) < now() - interval '3 years'
    and (a.idle_warned_at is null
         or a.idle_warned_at < myrtle_private.last_active(a.id))
  from public.accounts a
  where a.id = uid;
$$;

revoke all on function myrtle_private.idle_unwarned(uuid) from public, anon, authenticated;

-- The accounts to warn now, as a JSON list of {id, email}, at most
-- `max_count`: never tried first, then the longest since a try, oldest use
-- first. One with no email can't be warned, so it isn't listed and is never
-- deleted.
create function public.idle_accounts_to_warn(max_count integer)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'email', email)
    order by n), '[]'::jsonb)
  from (
    select a.id, u.email,
      row_number() over (
        order by a.idle_warn_tried_at nulls first,
          myrtle_private.last_active(a.id)
      ) as n
    from public.accounts a
    join auth.users u on u.id = a.id
    where coalesce(u.email, '') <> ''
      and myrtle_private.idle_unwarned(a.id)
    order by n
    limit greatest(max_count, 0)
  ) due;
$$;

revoke all on function public.idle_accounts_to_warn(integer) from public, anon, authenticated;
grant execute on function public.idle_accounts_to_warn(integer) to service_role;

-- Records a send: `sent` when Resend took the warning, else a failed try.
-- A reader who came back while the batch was sending is no longer idle, so
-- nothing is recorded for them. True when recorded.
create function public.mark_idle_warned(account uuid, sent boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not coalesce(myrtle_private.idle_unwarned(account), false) then
    return false;
  end if;
  update public.accounts
    set idle_warn_tried_at = now(),
        idle_warned_at = case when sent then now() else idle_warned_at end
    where id = account;
  return true;
end;
$$;

revoke all on function public.mark_idle_warned(uuid, boolean) from public, anon, authenticated;
grant execute on function public.mark_idle_warned(uuid, boolean) to service_role;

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
