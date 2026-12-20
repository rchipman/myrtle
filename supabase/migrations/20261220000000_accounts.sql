-- Myrtle accounts (account-signin, 2026-12-20).
--
-- One row per reader who signs in, keyed by their auth user. Row-level
-- security lets a reader read and change only their own row. account-sync
-- adds the progress and settings beside it; every table of a reader's must
-- reference accounts(id) (or auth.users) with on delete cascade, so Delete
-- my account removes all of it at once.

create table public.accounts (
  id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.accounts enable row level security;

create policy "A reader reads their own account"
  on public.accounts for select
  to authenticated
  using ((select auth.uid()) = id);

-- No insert, update or delete policies: the row is made by the trigger
-- below and removed by delete_my_account(), never by the browser.

revoke all on public.accounts from anon;
grant select on public.accounts to authenticated;

-- The row is made when the auth user is, whichever way they signed in.
create function public.handle_new_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.accounts (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_account() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_account();

-- Delete my account: removes the caller's auth user, and with it, by
-- cascade, every row of theirs. Runs as its owner so the browser needs no
-- service key; it only ever deletes auth.uid(), the caller.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = me;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
