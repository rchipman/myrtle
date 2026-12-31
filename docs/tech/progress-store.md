# The progress store

What a reader has done, kept in their own browser. This page covers the
record shapes, how two copies merge, how the browser copy is read and written,
and the export and import file. The rules that turn records into XP, streaks,
awards and reviews are a separate layer, only named here.

Source files: `src/lib/progress/model.ts` (shapes, merge, export and import),
`src/lib/progress/store.ts` (the browser copy), `src/lib/progress/hooks.ts`
(React side), `src/lib/progress/rules.ts` (what the records mean),
`src/lib/progress/plans.ts` (a reading plan's days), and
`src/lib/progress/dates.ts` (the local day).

## One value, records not counters

Everything lives in one JSON value under the localStorage key
`myrtle-progress-2`, version 2 (`PROGRESS_VERSION`). Version 1 lived under
`myrtle-progress`; that key is left for a tab still open on an older build
and merged in on each load (see "Version 1" below). It holds timestamped
records, never totals. XP, stations, streaks, review schedules and awards are
computed from the records in `rules.ts` and `milestones.ts`, so nothing is
counted twice and a rule can change without migrating anyone's data.

Each record carries `at` (milliseconds) and `day` (the reader's local day,
`YYYY-MM-DD`, from `dates.ts`), and for sync an `id`, the Lamport `seq` it
was made at and the reset generation `g` it was made in (absent is 0). The
copy keeps `clock` (the highest `seq` it has seen) and `reset` (the latest
Start over or Replace). The rule they serve is docs/plans/sync-design.md.
The lists are:

- `reads`: a key idea read for 20 seconds (`READ_CREDIT_SECONDS`), at most one
  per idea, session and day on a device (two devices may each have one; the
  rules count an idea once). A `session` marks a read made inside a Path
  session.
- `answers`: every quiz answer kept; `rules.ts` decides which count.
- `milestones`: each sitting of a review (`station:ur`, `cards:10`,
  `book:ruth`), passed or not.
  Tests are kept here too, by id: `test:<book>`, `pathtest:<path>` and
  `testamenttest:<old-testament or new-testament>`.
- `reflections`: a private note for a Path session or a book's end, one per
  session and day on a device (saving again edits it).
- `chapters`: a chapter marked read or unmarked, with how it was finished.
- `marks`: highlighted or noted verse runs, keyed by book and verse, so they
  show in both translations.
- `echoes`: a saved link between two passages, with an optional note.
- `takes`: a card earned by reading every page of its idea, its questions still to answer. `given` marks one the book's deck gave, which never stamps a Path stop; one without it was an Explorer's choice and keeps the stamp it earned.
- `uses`: seconds a day spent listening or watching on each device (`dev`,
  from `myrtle-device`), summed when counted and capped at a day; and the
  first opening of each glossary entry and Atlas place.
- `plans`: a reading plan: what to read, its first and last day, and when it
  was begun. My Journey starts one (reading-plan.tsx),
  and marks it finished when all of it is read. What is done is never stored: `plans.ts`
  works it out from the reads, chapters and Path records since the first day,
  taking a stop's day from its last read or answer in the hour before the stamp
  (a stamp keeps only its time, which another time zone puts on another day),
  and shares the parts over the days by the minutes in
  `src/lib/content/plan-catalog.ts`.
  While it is paused, `paused` holds the day it was paused. `resumePlan` clears
  it, moves the days to come on by the time away and adds that to `rested`,
  which the day count leaves out. `changeEnd` gives a changed last day.
  Ending a plan sets `closed`; nothing read is undone.
- `lastViewed`: the one thing last opened, for the Continue pill.
  A key idea is stored by its one page's address; `lastViewedOnSite` opens its
  deck.
- `mode`: Explorer or Scholar. It changes how progress is read, never what is
  kept.
- `seen`: celebrations already shown (`station:ur`, `award:seven-days`,
  `weaving:abraham` for a finished weaving, `weaving:abraham:the-story` for a band).

A book's own progress, the Bible's chapters and a Path session's progress are
kept apart (`bookSide`, `sessionSide`), but the card shelf, reviews, streaks
and XP count all of them.

## Merge: union by id, latest by counter

`normalize` gives a record from before ids an id hashed from its old key,
drops records from before the latest reset, keeps one record per key and
sorts by time, so equal states serialise equally. `mergeProgress` is the
union of two copies passed through `normalize`; it is commutative,
associative and idempotent (`sync.test.ts`). "Later" means later in order:
`seq` first, `at` only between equal counters, then the id, so a device's
wrong clock can't decide which edit wins. The keys and tie-breaks:

- reads, answers, milestones: one per id; all kept.
- reflections: the last edit per id; a tie keeps the longer text.
- chapters: the last mark per chapter; a tie goes to "read". Each way it was
  finished (`listened`, `read`) keeps when it was last seen (`ways`) and the
  chapter keeps its last unmark (`cut`); a way counts while it is later than
  the cut, whichever device saw it, so a listen on one device and a tick on
  another both count, an unmark clears both, and the merge is the same in any
  grouping.
- marks (by id) and echoes (by book, other and link): the last edit; a tie
  goes to the removed one. A removed record stays as `gone: true`, so a merge
  cannot bring it back.
- takes: the first take of each idea, one taken by choice before one the deck gave.
- uses: a device's day of time keeps the larger count; an opening keeps the
  first.
- plans: the last edit per id. The one running is the one begun last
  (`runningPlan`), so an edit to an older plan never takes its place.
- `lastViewed` and `mode`: the later one. `seen`: the earlier time, but a
  chapter's `opened:` key keeps the later.
- `reset`: the higher generation; the other copy's records, celebrations and
  last view from before it are dropped. `clock`: the higher.
- Fields and top-level values this build doesn't know are kept; a list of
  them from both copies is joined by id. A record can't claim a generation
  its copy hasn't reached.

That merge is a sync (`syncProgress`, for account-sync). Combine on import is
the reader's choice to keep everything from both files, so `combinedWith`
lifts both to the higher generation first and drops nothing.

## The browser copy

`store.ts` holds one cached parse, so `getProgress()` returns the same object
until the stored string changes (what `useSyncExternalStore` needs). Writes
dispatch a `myrtle-progress-change` event for this tab; the `storage` event
covers other tabs. Nothing in `store.ts` imports React.

- On the server, `getProgress()` is empty. Hooks return `null` on the server
  and through hydration, so pages prerender the same for everyone and never
  read storage or the clock at build time.
- Every storage access is guarded. If the browser refuses (private mode,
  blocked or full), the store keeps progress in memory for the page view and
  `progressIsSaved()` turns false for the UI to say so.
- `parseStored` never throws. Bad JSON or a value that isn't progress starts
  fresh and flags `corrupt`; one bad record in a list is dropped, not the
  whole list, and flags `dropped`. Either way the next write first copies the
  old string to `myrtle-progress-corrupt` (only if that key is empty). A value
  from a newer version (`newer`) is read as far as it goes and never written
  over: the page view works from memory.
- Every write goes through `update`, which stamps each new record with an id,
  the next `seq` and the current generation. `startOver()` empties progress
  in a new generation (no button yet); `replaceProgress` puts the file in a
  new generation too.
- Version 1: `getProgress` merges the `myrtle-progress` value in, until a
  write of this page view holds it. Its records keep their hashed ids, so it
  adds nothing twice; after a Start over it is dropped by its generation. On a
  full store, a write lets the v1 value go once it is all in version 2.
- Adding a record list needs its schema in `LISTS`, its old key in
  `naturalKey` and its winner in `normalize`; parsing, merging, the future
  clamp and the import limits go over `LISTS`.

## Export and import

`toExportFile` wraps the state as `{ kind: "myrtle-progress", exportedAt,
progress }`. `parseImportFile` is strict where `parseStored` is forgiving: the
whole file must be a valid progress file of version 1 or 2, or nothing is
imported, with a plain English error for the reader. Limits: 12 million
characters, 100,000 records per list, nothing dated more than a day ahead, a
record's day within the time zones of its time, an answer's choice at most 50
and a review's right at most its total. The caller then chooses
`combineProgress` (merge, nothing lost) or `replaceProgress` (this browser
becomes the file, in a new generation). `undoImport` puts the copy from
before back in a new generation too, so a sync that already carried the
import to the account cannot merge it back. `takeAccountCopy` writes the
account's copy as it is, for account sync when another reader signs in on
this browser (`src/lib/account/sync.ts`). The last reader's progress is kept
first, under `myrtle-progress-other-account:` and their owner record (account
id and a hash of the email), and merged back when they sign in here again.

## Tests

`model.test.ts`, `rules.test.ts` and the other `*.test.ts` files beside the
code cover the merge, the corrupt start and the rules. `sync.test.ts` runs
two and three devices through the real store in different time zones and
clocks, with Start over, Replace, an older build's v1 key and a newer build's
fields, and imports `fixtures/v1-export.json`, an export from the release
before ids.
