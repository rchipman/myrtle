# The database check (check:db), for Myrtle's Supabase

Rob, 2026-12-14: "you can defer the attic check for now, for myrtle plan one
for supabase". Status item `tfl-kit-db`. Built with `account-sync` (after
MVP, shipped switched off), and it passes before the switch goes on.
Ratings (apps-and-accounts.md, step 1) are the first tables it guards.

**Built (tfl-kit-db, 2026-12-20), as far as this Mac allows.** `npm run
check:db` (scripts/check/db.ts, its rules in scripts/check/db.json, times in
db-baseline.json) runs on every build:main, one line a run in the studio's
`products/myrtle/logs/db-log.jsonl`. This Mac has no Docker for the Supabase
CLI, so it runs the real migrations in PGlite with supabase/standin standing
in for Supabase's auth, Vault and roles: parts 1 and 3 below in full, part 2
as its own advisor (row-level security on every table, definer functions
with a search_path, nothing a visitor may run, every foreign key indexed).
Supabase's own advisors (2) and the live schema compare (4) run against the
hosted project with `npm run check:db:live` (scripts/check/db-live.ts,
account-db-live, 2026-12-30): read-only, by the signed-in Supabase CLI, with
accepted advisor findings and their reasons in db.json. Part 5 is not built. Not yet on /tfl/kit, and
not yet in the studio kit for Attic and Woodshed.

## What it guards, most important first

1. **A reader sees only their own rows.** The one thing that must never
   break. Against a local Supabase (the CLI's Docker stack), the check signs
   in two test readers and a visitor with no account, then tries every
   table each way:
   - reader A reads, writes, updates and deletes their own rows;
   - reader A cannot read, change or delete reader B's rows, even by id;
   - a visitor can add a rating and nothing else, and cannot read ratings
     back (no page, stars or tags leak);
   - deleting an account removes every row that reader owns.
     Any table missing from these tests fails the check, so a new table
     cannot ship without its rules.
2. **Supabase's own advisors are clean.** The security advisor (a table
   without row-level security, a policy that lets anyone in, a function or
   view that skips the rules) and the performance advisor (a foreign key
   without an index, an unused or duplicate index). Run against the local
   stack on every check, and against the live project before the switch goes
   on. Each finding fails unless accepted in `db-baseline.json` with a reason.
3. **The queries Myrtle makes stay fast.** Seeded with a realistic load
   (say 10,000 readers, each with a year of progress, notes and ratings),
   the check times the handful of queries the app makes: load my progress,
   save a step, sync a batch, add a rating, delete my account. Like
   check:speed: the slowest of a few runs per query, a baseline, fail at 1.5x
   slower or over a fixed limit. It also reads each query's plan and fails on
   a full table scan of a reader table, which is what a missing index looks
   like before the table is big enough to be slow.
4. **The live schema is the one in git.** Every change goes through a
   migration file; the check fails if the live project differs from the
   migrations (someone changed it by hand in the dashboard).
5. **Room left on the plan.** Rows and storage against the plan's limits,
   reported on /tfl/kit; it warns at 70% and never fails a build.

## How it runs

- On every `build:main` once the accounts code exists: the local stack,
  tests 1 to 4, no network, no live data. Without Docker it stops with a
  clear message rather than passing quietly.
- Against the live project: the advisors and the schema compare only,
  read-only, before the switch goes on and then weekly. Its key lives in
  the environment, never in the repo or the log.
- Test readers are made by the check and removed after it; it never signs
  in as a real reader.

## Open for Rob, when accounts are built

- Notes and reflections: encrypted on the device, or not synced at all
  (already open on `account-sync`). It changes what test 1 checks: with
  encryption, the check also confirms the server holds only ciphertext.
- Free tier while off, Pro when on (apps-and-accounts.md).

The exact Supabase CLI commands and advisor endpoints are confirmed against
the installed CLI when this is built, not taken from this plan.

## Then into the kit

Same as the others: plain Node, the app's own table list and queries in a
config file, so Attic and Woodshed can carry it. Attic is deferred (Rob,
2026-12-14).
