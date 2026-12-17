# The progress store

What a reader has done, kept in their own browser. This page covers the
record shapes, how two copies merge, how the browser copy is read and written,
and the export and import file. The rules that turn records into XP, streaks,
awards and reviews are a separate layer, only named here.

Source files: `src/lib/progress/model.ts` (shapes, merge, export and import),
`src/lib/progress/store.ts` (the browser copy), `src/lib/progress/hooks.ts`
(React side), `src/lib/progress/rules.ts` (what the records mean), and
`src/lib/progress/dates.ts` (the local day).

## One value, records not counters

Everything lives in one JSON value under the localStorage key
`myrtle-progress`, version 1 (`PROGRESS_VERSION`). It holds timestamped
records, never totals. XP, stations, streaks, review schedules and awards are
computed from the records in `rules.ts` and `milestones.ts`, so nothing is
counted twice and a rule can change without migrating anyone's data.

Each record carries `at` (milliseconds) and `day` (the reader's local day,
`YYYY-MM-DD`, from `dates.ts`). The lists are:

- `reads`: a key idea read for 20 seconds (`READ_CREDIT_SECONDS`), at most one
  per idea, session and day. A `session` marks a read made inside a Path
  session.
- `answers`: every quiz answer kept; `rules.ts` decides which count.
- `milestones`: each sitting of a review (`station:ur`, `cards:10`,
  `book:ruth`), passed or not.
- `reflections`: a private note for a Path session or a book's end.
- `chapters`: a chapter marked read or unmarked, with how it was finished.
- `marks`: highlighted or noted verse runs, keyed by book and verse, so they
  show in both translations.
- `echoes`: a saved link between two passages, with an optional note.
- `takes`: an Explorer card taken without its questions.
- `uses`: seconds a day spent listening or watching, and the first opening of
  each glossary entry and Atlas place.
- `lastViewed`: the one thing last opened, for the Continue pill.
- `mode`: Explorer or Scholar. It changes how progress is read, never what is
  kept.
- `seen`: celebrations already shown (`station:ur`, `award:seven-days`).

A book's own progress, the Bible's chapters and a Path session's progress are
kept apart (`bookSide`, `sessionSide`), but the card shelf, reviews, streaks
and XP count all of them.

## Merge: latest wins, gone stays gone

`normalize` sorts every list by time and keeps one record per key, so equal
states serialise equally. `mergeProgress` is the union of two copies passed
through `normalize`; it is order-independent, and merging a copy with itself
changes nothing. The keys and tie-breaks:

- reads: first read of an idea per session and day (earliest `at` wins).
- answers: quiz, question and time; none are dropped.
- milestones: milestone and time.
- reflections: latest per session and day; a later day stacks above earlier
  ones. A tie keeps the longer text. An empty note means cleared.
- chapters: latest mark per chapter wins; a tie goes to "read". While a
  chapter stays read, the ways it was finished (`listened`, `read`) add up.
- marks and echoes: latest edit per id wins; a tie goes to the removed one.
  A removed record stays as `gone: true`, so a merge cannot bring it back.
- takes: the first take of each idea.
- uses: a day's time keeps the longer copy; an opening keeps the first.
- `lastViewed`: the later one. `mode`: the later one. `seen`: the earlier time.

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
- `parseStored` never throws. Bad JSON or an unknown version starts fresh and
  flags `corrupt`; the next write first copies the old string to
  `myrtle-progress-corrupt` (only if that key is empty). One bad record in a
  list is dropped, not the whole list.
- New record lists were added after version 1 shipped, each with a default of
  empty, so older files still read. Adding a list needs the schema, the
  default, `normalize`, `mergeProgress` and `parseStored` all updated.

## Export and import

`toExportFile` wraps the state as `{ kind: "myrtle-progress", exportedAt,
progress }`. `parseImportFile` is strict where `parseStored` is forgiving: the
whole file must be a valid progress file, or nothing is imported, with a plain
English error for the reader. Limits: 5 MB, and 100,000 records per list. The
caller then chooses `combineProgress` (merge, nothing lost) or
`replaceProgress` (this browser becomes the file).

Watch for: the record-count limit check lists the lists one by one, and
`takes` is not in it. Add any new list there too.

## Tests

`model.test.ts`, `rules.test.ts` and the other `*.test.ts` files beside the
code cover merge order-independence, the corrupt start and the rules.
