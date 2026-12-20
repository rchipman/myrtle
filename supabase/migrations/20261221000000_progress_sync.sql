-- Progress and settings sync (account-sync, 2026-12-21).
--
-- One row per reader: their progress (docs/plans/sync-design.md) with the
-- journal text taken out, the journal text encrypted on its own, and their
-- synced settings. The browser merges by the sync rule and writes the whole
-- copy back with the revision it started from; a write that lost a race is
-- refused as stale, and the browser pulls, merges and tries again, so no
-- device's work is lost.
--
-- Notes and reflections are encrypted here, before they are stored, with a
-- key held in Supabase Vault (made below, never in the repo or the browser):
-- a dump of the table, or of the whole database, shows no journal text.
-- Supabase's disk and backup encryption covers the rest.
--
-- The browser can't touch the table: it calls pull_progress() and
-- push_progress(), which check the caps (no Moby-Dick in a reflection) and a
-- write rate before anything is stored. Over a cap the write is refused with
-- a code the browser turns into a plain message, and nothing saved is lost.

create extension if not exists pgcrypto with schema extensions;

create table public.progress (
  id uuid primary key references public.accounts (id) on delete cascade,
  -- Bumped by every write; a write names the one it started from.
  rev bigint not null default 0,
  -- The progress value with every reflection's text and every mark's and
  -- echo's note taken out (the browser's splitJournal), so it holds none.
  doc jsonb not null default '{}'::jsonb,
  -- Those texts, keyed "reflections/3" (list and index in doc), as one
  -- pgp_sym_encrypt'ed JSON object. Only ciphertext.
  journal bytea,
  -- Synced settings: {"key": {"v": "<stored value>", "at": ms}}.
  settings jsonb not null default '{}'::jsonb,
  -- Plain-text bytes of doc, journal and settings, for the size cap.
  bytes integer not null default 0,
  updated_at timestamptz not null default now(),
  -- The write rate: writes in the window that began at window_at.
  window_at timestamptz not null default now(),
  window_writes integer not null default 0
);

alter table public.progress enable row level security;

-- No policies and no grants: only the two functions below, which run as
-- their owner and only ever touch auth.uid()'s row.
revoke all on public.progress from public, anon, authenticated;

-- The journal key: 32 random bytes made inside the database, once.
do $$
begin
  if not exists (
    select 1 from vault.secrets where name = 'myrtle_journal_key'
  ) then
    perform vault.create_secret(
      encode(extensions.gen_random_bytes(32), 'hex'),
      'myrtle_journal_key',
      'Encrypts readers'' notes and reflections (account-sync)'
    );
  end if;
end;
$$;

create function public.journal_key()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  k text;
begin
  select decrypted_secret into k
    from vault.decrypted_secrets
   where name = 'myrtle_journal_key';
  if k is null then
    raise exception 'myrtle:no-key' using errcode = 'P0001';
  end if;
  return k;
end;
$$;

revoke all on function public.journal_key() from public, anon, authenticated;

-- The caps. A heavy reader's year is about 1.8 MB of progress; a browser
-- holds about 5 MB in all, so a copy bigger than 6 MB could never come back
-- down to a device. Entries and rate are far past any reader.
create function public.progress_caps()
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'reflection', 2000,   -- characters in one reflection (model.ts)
    'note', 4000,         -- characters in one mark's or echo's note
    'journal', 20000,     -- journal entries per account
    'records', 200000,    -- progress records per account
    'bytes', 6000000,     -- doc, journal and settings, in bytes
    'settings', 40,       -- synced settings
    'setting', 4000,      -- bytes in one setting's value
    'writes', 30,         -- writes per window
    'window', 300         -- the window, in seconds
  );
$$;

-- Everything stored for the caller, journal decrypted; an empty copy at
-- revision 0 when nothing is stored yet.
create function public.pull_progress()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  cur public.progress;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select * into cur from public.progress where id = me;
  if not found then
    return jsonb_build_object(
      'rev', 0, 'doc', null, 'journal', '{}'::jsonb, 'settings', '{}'::jsonb
    );
  end if;
  return jsonb_build_object(
    'rev', cur.rev,
    'doc', cur.doc,
    'journal', case when cur.journal is null then '{}'::jsonb
      else extensions.pgp_sym_decrypt(cur.journal, public.journal_key())::jsonb
    end,
    'settings', cur.settings
  );
end;
$$;

-- Stores the caller's copy if base_rev is still the stored revision, and
-- returns the new one; -1 when the write rate is past its cap (returned, not
-- raised, so the count stands). Refused, with nothing changed: myrtle:stale (another
-- device wrote first), myrtle:newer (a newer build's copy is stored),
-- myrtle:too-long, myrtle:too-many, myrtle:too-big,
-- myrtle:bad (not a progress copy, or journal text left in doc).
create function public.push_progress(
  base_rev bigint,
  doc jsonb,
  journal jsonb,
  settings jsonb
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  caps jsonb := public.progress_caps();
  cur public.progress;
  k text;
  val jsonb;
  n integer;
  records integer := 0;
  size integer;
  rate_at timestamptz;
  rate_n integer;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  insert into public.progress (id) values (me) on conflict do nothing;
  select * into cur from public.progress where id = me for update;

  -- The rate first, so a flood is turned away before any work.
  if cur.window_at > now() - make_interval(secs => (caps->>'window')::int) then
    rate_at := cur.window_at;
    rate_n := cur.window_writes + 1;
  else
    rate_at := now();
    rate_n := 1;
  end if;
  update public.progress
     set window_at = rate_at, window_writes = rate_n
   where id = me;
  if rate_n > (caps->>'writes')::int then
    -- Returned, not raised, so the count stands: nothing else is stored.
    return -1;
  end if;

  if jsonb_typeof(doc) is distinct from 'object'
     or jsonb_typeof(doc->'v') is distinct from 'number'
     or (doc->>'v')::numeric < 2
     or jsonb_typeof(journal) is distinct from 'object'
     or jsonb_typeof(settings) is distinct from 'object' then
    raise exception 'myrtle:bad' using errcode = 'P0001';
  end if;
  if jsonb_typeof(cur.doc->'v') = 'number'
     and (cur.doc->>'v')::numeric > (doc->>'v')::numeric then
    raise exception 'myrtle:newer' using errcode = 'P0001';
  end if;
  if base_rev is null or cur.rev is distinct from base_rev then
    raise exception 'myrtle:stale' using errcode = 'P0001';
  end if;

  -- The journal text lives only in journal, encrypted.
  if jsonb_path_exists(doc, '$.reflections[*].text')
     or jsonb_path_exists(doc, '$.marks[*].note')
     or jsonb_path_exists(doc, '$.echoes[*].note') then
    raise exception 'myrtle:bad' using errcode = 'P0001';
  end if;

  n := 0;
  for k, val in select * from jsonb_each(journal) loop
    n := n + 1;
    if k !~ '^(reflections|marks|echoes)/[0-9]{1,6}$'
       or jsonb_typeof(val) <> 'string' then
      raise exception 'myrtle:bad' using errcode = 'P0001';
    end if;
    if char_length(val #>> '{}') > (caps->>(
         case when k like 'reflections/%' then 'reflection' else 'note' end
       ))::int then
      raise exception 'myrtle:too-long' using errcode = 'P0001';
    end if;
  end loop;
  if n > (caps->>'journal')::int then
    raise exception 'myrtle:too-many' using errcode = 'P0001';
  end if;

  for k, val in select * from jsonb_each(doc) loop
    if jsonb_typeof(val) = 'array' then
      records := records + jsonb_array_length(val);
    end if;
  end loop;
  if records > (caps->>'records')::int then
    raise exception 'myrtle:too-many' using errcode = 'P0001';
  end if;

  n := 0;
  for k, val in select * from jsonb_each(settings) loop
    n := n + 1;
    if k !~ '^myrtle-[a-z0-9-]{1,40}$'
       or jsonb_typeof(val) <> 'object'
       or jsonb_typeof(val->'v') <> 'string'
       or jsonb_typeof(val->'at') <> 'number'
       or octet_length(val->>'v') > (caps->>'setting')::int then
      raise exception 'myrtle:bad' using errcode = 'P0001';
    end if;
  end loop;
  if n > (caps->>'settings')::int then
    raise exception 'myrtle:too-many' using errcode = 'P0001';
  end if;

  size := octet_length(doc::text) + octet_length(journal::text)
    + octet_length(settings::text);
  if size > (caps->>'bytes')::int then
    raise exception 'myrtle:too-big' using errcode = 'P0001';
  end if;

  update public.progress
     set rev = cur.rev + 1,
         doc = push_progress.doc,
         journal = case when push_progress.journal = '{}'::jsonb then null
           else extensions.pgp_sym_encrypt(push_progress.journal::text, public.journal_key())
         end,
         settings = push_progress.settings,
         bytes = size,
         updated_at = now()
   where id = me;
  return cur.rev + 1;
end;
$$;

revoke all on function public.progress_caps() from public, anon;
revoke all on function public.pull_progress() from public, anon;
revoke all on function public.push_progress(bigint, jsonb, jsonb, jsonb)
  from public, anon;
grant execute on function public.progress_caps() to authenticated;
grant execute on function public.pull_progress() to authenticated;
grant execute on function public.push_progress(bigint, jsonb, jsonb, jsonb)
  to authenticated;
