# Named-scholar sweep

Every line of reader text that names a scholar or a writer ("Hayes argues...", "Rashi reads...", "according to Josephus") must cite a page where that person says it (named-scholar-sweep, 2026-12-16). The key-idea check's verifiers kept finding lines it never flagged: in Esther, Christine Hayes is credited with a contrast to Daniel that her lecture doesn't make.

`npm run -s check:named-scholars` finds every such sentence in `content/` (2643 at the start) and fails on any without a checked verdict. Verdicts live in `verdicts/<unit>.json`, one file per unit: a book (its ideas, reception, book.json), or a folder or file under `content/` (people, places, reference, paths, world-events...). Each verdict keeps the sentence, the names, the sources that back it and what the checker saw. A verdict is keyed by the sentence's hash, so a line edited later counts as new and must be checked again.

## Commands

- `npm run -s check:named-scholars -- totals`: open, ok, fixed and not-a-scholar per unit.
- `... -- open <unit> [<unit>...]`: the open lines as JSON: `key`, `file`, `field` (the JSON path), `sentence`, `names` (the names the scan saw; read the whole sentence, it may name more), `naming` (sources in reach whose author or title carries a name: look at these first) and `others` (the rest of the sources in reach: footnotes in the paragraph, then the enclosing claim, entry or file).
- `... -- mark <key> ok|fixed|not-a-scholar --sources id1,id2 --note "..."`.
- `... -- verify <key> ok|fail --note "..."`: a fresh agent's check of a `fixed` line. A fixed line stays open until it passes.
- `... -- prune`: drops verdicts whose sentence is gone. Run it after rewording lines.

## The writer's loop (Opus, one unit at a time)

For each open line in the unit:

1. Read the sentence in its file, with the paragraph around it. Note every person or work it says said, held, wrote, argued or did something (the scan's `names` can miss a first name or a second scholar).
2. **Not an attribution?** A Bible figure, a place, a state or a people, a heading that is only a name, a plain history line about someone (a king's reign, when a hymn was first sung) that its own source covers: `mark <key> not-a-scholar --note "why"`. A historical person's own words or view ("Joseph Smith said reading James led him to pray") are an attribution: check them.
3. **Open the sources in reach** with WebFetch, `naming` first (look each id's `url` up in `content/sources.json` or `content/sources/*.json`). The line passes when a page you opened names the person and says they hold what the line says. A Wikipedia or encyclopedia page that names the scholar and gives the view counts; the scholar's own work counts. `mark <key> ok --sources <the ids that say it> --note "what you opened and saw"`.
4. **No page backs it.** Find an openable page that does (the kinds and rules in `docs/idea-check/agents/writer-brief.md`, How to fix one, steps 2 to 4: never a book you can't open, never a page you didn't open, never an invented citation, author, page or URL). Add the source entry if it's new and cite it:
   - in idea `body` and `deeper`, one-sheet and event-sheet prose: `[^source-id]` right after the sentence (the paragraph may already use them);
   - in a claim, a debated position, a reception entry, an event or any object with a `sources` list: add the id to that list.
5. **Still nothing**, or the page says something else: change the words so they say only what the cited pages say. Drop the name and say it plainly ("some scholars read...", "a common reading is...") when the view is real but not this person's, or drop the clause. Never keep a name you couldn't confirm.
6. After a change, run `open <unit>` again: the edited sentence has a new key. `mark <new key> fixed --sources ... --note "what was wrong, what changed, what the new page says"`.

Rules from the key-idea check hold: content keeps `"status": "draft"`; Bible quotes only from `npm run -s verse -- "<ref>"`, word for word; no em dashes in reader text; change only what the line needs; a source's `author` and `year` come from the page you opened.

When a unit's lines are all marked: `prune`, `npm run -s validate` (0 errors), `npx prettier --write` on the files you changed, and commit the unit (`Named-scholar sweep, <unit>: <counts>, <a few real fixes in plain words> (named-scholar-sweep)`).

## The verifier (fresh Sonnet, read-only)

For each `fixed` line in a unit: read the sentence as it is now and its verdict note, open every source in its `--sources` with WebFetch, and confirm the page names the person (if the line still names one) and says what the line says, and that the change did not add an error. Then `verify <key> ok|fail --note "what you opened and saw"`. A page that will not load fails unless another cited page you opened says the same. A failed line goes back to the writer, who fixes it and marks it again. Lines marked `ok` or `not-a-scholar` are not re-checked by default; the verifier spot-checks one in ten of them and reports any it disagrees with.

Rob gets counts only.
