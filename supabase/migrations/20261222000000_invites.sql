-- Invite codes (account-invite-codes, 2026-12-22).
--
-- Sign-in ships closed to the public (NEXT_PUBLIC_ACCOUNTS=invite); a code
-- from Rob opens it on a reader's browser. A code has a label (who it's
-- for), a number of accounts it may open and an end date. Making one is
-- `npm run invite`, which calls make_invite() with the project's secret key.
--
-- The codes live outside public, so neither the API nor a reader can list
-- them. A visitor may only ask check_invite() whether one code is open; a
-- signed-in reader claims theirs with claim_invite(), which marks their
-- account with it. A code's uses are the accounts that claimed it, so
-- opening the link on another device costs nothing, and Delete my account
-- frees the place.

create schema if not exists myrtle_private;
revoke all on schema myrtle_private from public, anon, authenticated;

create table myrtle_private.invites (
  code text primary key,
  label text not null,
  uses integer not null check (uses > 0),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table myrtle_private.invites enable row level security;
revoke all on myrtle_private.invites from public, anon, authenticated;

-- The code this reader's account was opened with, or null.
alter table public.accounts add column invite text;
create index accounts_invite_idx on public.accounts (invite);

-- 'open', 'used-up', 'expired' or 'unknown'. The code is upper-cased first,
-- so a typed one in lower case still matches.
create function public.invite_status(c text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  inv myrtle_private.invites;
  taken integer;
begin
  select * into inv from myrtle_private.invites where code = upper(trim(c));
  if not found then
    return 'unknown';
  end if;
  if inv.expires_at < now() then
    return 'expired';
  end if;
  select count(*) into taken from public.accounts where invite = inv.code;
  if taken >= inv.uses then
    return 'used-up';
  end if;
  return 'open';
end;
$$;

revoke all on function public.invite_status(text) from public, anon, authenticated;

-- A visitor's one question: is this code open?
create function public.check_invite(code text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select public.invite_status(code);
$$;

revoke all on function public.check_invite(text) from public;
grant execute on function public.check_invite(text) to anon, authenticated;

-- A signed-in reader's account takes its place under the code. An account
-- that already holds a code keeps it and is told 'open'; a full or ended
-- code isn't recorded and says why.
create function public.claim_invite(code text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  c text := upper(trim(code));
  st text;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.accounts where id = me and invite is not null
  ) then
    return 'open';
  end if;
  -- One claim at a time per code, so the last place can't be taken twice.
  perform 1 from myrtle_private.invites i where i.code = c for update;
  st := public.invite_status(c);
  if st = 'open' then
    update public.accounts set invite = c where id = me;
  end if;
  return st;
end;
$$;

revoke all on function public.claim_invite(text) from public, anon;
grant execute on function public.claim_invite(text) to authenticated;

-- Rob's script, with the project's secret key (service_role) only. Returns
-- the new code: 10 characters with no 0, O, 1 or I to misread, about 50
-- bits, far past guessing through check_invite.
create function public.make_invite(label text, uses integer, days integer)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea;
  c text;
begin
  if coalesce(trim(label), '') = '' or uses is null or uses < 1
     or days is null or days < 1 then
    raise exception 'a label, uses of 1 or more and days of 1 or more'
      using errcode = '22023';
  end if;
  loop
    bytes := extensions.gen_random_bytes(10);
    c := '';
    for i in 0..9 loop
      c := c || substr(alphabet, get_byte(bytes, i) % 32 + 1, 1);
    end loop;
    exit when not exists (select 1 from myrtle_private.invites where code = c);
  end loop;
  insert into myrtle_private.invites (code, label, uses, expires_at)
    values (c, trim(label), uses, now() + make_interval(days => days));
  return c;
end;
$$;

revoke all on function public.make_invite(text, integer, integer) from public, anon, authenticated;
grant execute on function public.make_invite(text, integer, integer) to service_role;
