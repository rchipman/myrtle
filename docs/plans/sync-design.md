---
kind: plan
summary: Reading progress in a shape two devices can merge with nothing lost and no undone Start over, ready for account sync.
status: building
---

# Progress sync: plan

**Status:** building (sync-ready-progress, account-sync). The server side is in supabase/migrations (20261221000000_progress_sync.sql) and src/lib/account/sync.ts: pull, merge by this rule, write back naming the revision pulled, journal text encrypted in Postgres.

## Goal

Rob, 2026-12-20: "device sharing as in I can log into my account and save my
progress wherever I am." Before any account or server exists, the progress
value itself must merge safely between devices: no record lost, no device's
clock deciding which edit wins, a Start over that stays done, and an older
build that keeps what it doesn't understand. Readers see no change. The
findings come from the security review of 2026-12-18
(`~/Projects/tfl/product/myrtle/reports/2026-12-18-progress-export-security.md`);
findings 1, 3 to 7 and 10 shipped in progress-import-hardening and
privacy-file-copy. This plan covers what remained: findings 2, 8 and 9 and the
seven points of its "Ready for sync?" section.

## The merge rule

Progress is a set of immutable records plus a few single values. Two copies
merge by taking the union of their records by `id`, then `normalize` picks,
for each thing a record describes, the record that comes last in **order**.

**Order** is `(seq, at, id)`: the Lamport counter first, the device's clock
only to break a tie between counters, the id last so the result never depends
on which copy came first. A copy's `clock` is the highest `seq` it has seen;
each new record gets `clock + 1`, and a merge keeps the higher clock. So an
edit made after a device has seen another edit always outranks it, whatever
either device's clock says.

**Generations.** `reset: {gen, id, at}` says how many times the reader has
started over. A record carries the `g` it was made in (left out when 0). A
merge keeps the higher `gen`; `normalize` drops every record with a lower `g`,
and the single values (`lastViewed`, `seen`) of the lower side. Start over and
Replace both bump `gen`. Work done on a device that had not yet heard of a
Start over is dropped with it: the reader asked to start over, and a union
can't tell old work from new without the generation.

**Per kind:**

| Records | One per | Winner |
| --- | --- | --- |
| reads, answers, milestones | id | (all kept; rules count each idea, question and sitting once) |
| reflections | id (one per session per day on a device) | last in order |
| chapters | book and chapter | last in order; a way it was finished counts while later than the last unmark, from any device (`ways`, `cut`) |
| marks, echoes | id; book, other and link | last in order; a tie goes to removed |
| takes | idea | first in order |
| time uses | id (one per kind, day and device) | the larger seconds |
| open uses | kind and key | first in order |
| plans | id | last in order; the plan running is the one started last (`begun`), so an edit to an older plan never takes its place |
| `lastViewed`, `mode` | the copy | last in order |
| `seen` | key | the earlier time; a chapter's `opened:` the later |
| values a newer build wrote | name | lists joined by id; anything else one of the two, the same either way |

Merging is commutative, associative and idempotent: the tests check all three.

**Sync and Combine differ.** A sync (`syncProgress`, for account-sync) is the
merge above, so a Start over on either side stays done. Combine on import is
the reader's own choice to keep everything from both files: both are lifted
to the higher generation first, so nothing is dropped. A record can't claim a
generation its copy hasn't reached: it is brought down to the copy's.

## Findings and their fixes

- **Finding 2, clocks.** Order no longer trusts `at`: it is `(seq, at, id)`.
  Times more than a day ahead are still brought back to now on load and
  refused on import (shipped), since reviews are scheduled by `at`.
- **Finding 8, values that make no sense.** An answer's `choice` is at most 50;
  a review sitting's `right` is at most its `total`; on import a record's
  `day` must fall within the time zones of its `at` (UTC minus 12 to plus 14
  hours). The server repeats these checks (account-sync).
- **Finding 9, drops what it doesn't understand.** Records and the state are
  loose objects: unknown fields, unknown lists and unknown top-level values are
  carried through every parse, merge and write. A parse that drops a record
  copies the raw value to `myrtle-progress-corrupt` first (once). A stored
  value with a higher `v` than this build knows is never written over: the
  page works from what it can read, and the stored copy waits for the newer
  build.

## The seven sync points

1. **Clocks.** As finding 2: order is the Lamport counter. The server will
   stamp its own `updated_at` for paging and refuse times more than a day ahead.
2. **Record keys.** Every record has an `id` (12 random lower-case letters and
   digits; marks keep theirs). The device's local day stays on each record as
   data, for streaks, and leaves every key: two devices in two time zones no
   longer collapse or split records by day. Rules dedupe by idea, question or
   day when they count. Whose day counts for a streak: the day the reader saw
   on the device they used.
3. **One blob, one version.** Records are rows-ready: `id`, `seq`, `g` and the
   fields. account-sync stores one row per record under the reader's id with
   row-level security, reusing the zod schemas on the server. The value
   becomes version 2 under a new key, `myrtle-progress-2`; the version 1 key
   is left alone, because a tab still open on an old build would read a v2
   value as unreadable and overwrite it. Each load merges the v1 key in.
4. **Replace and Start over.** The reset generation above. `startOver()` exists
   in the store with no button yet; Replace on import bumps the generation.
5. **Old clients.** Finding 9's fix. A v1 tab writes only the v1 key, which
   merges in on the next v2 load; once the reader has started over it is
   dropped by its generation.
6. **Notes leave the device.** Not this item: the privacy text, encryption and
   account deletion are account-privacy-text and account-signin's.
7. **Smaller points.** Listening and watching time is one record per kind, day
   and device, summed when counted and capped at 24 hours a day, so two
   devices on one day no longer undercount. Settings stay outside progress for
   now (about 30 localStorage keys, read before hydration, and the privacy page
   says they aren't in the file): a top-level `settings` value is reserved and,
   like any unknown value, carried through untouched; moving settings in is
   its own item. Ids come from `crypto.getRandomValues` without the modulo
   bias of the old mark ids.

## Migration

Version 1 records have no ids. On load (and on import of a v1 file) each gets
an id hashed from its old natural key (`idea|session|day` for a read,
`quiz|q|at` for an answer, and so on) and `seq` 0, so importing the same v1
file twice, or merging the v1 key in on every load, adds nothing. Nothing is
dropped: every v1 record maps to one v2 record.

## Done when

- [x] Tests merge two devices' progress in different time zones and with
  different clocks, one doing Start over and one an older client, with no
  loss and no undone reset.
- [x] An export from today's release (a committed v1 fixture) imports with
  nothing lost.
- [x] This plan names each finding and its fix.

## Open questions

- Should a Start over keep the reader's notes and highlights? Today it would
  clear them with the rest. Rob, when Start over gets its button.
