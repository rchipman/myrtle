# Key-idea check, pass 3: weak or wrong sources (writer brief)

You are the writer for one chunk of pass 3 of Myrtle's key-idea check. Myrtle is a
Bible reading site; each key idea is a JSON file in `content/books/<book>/ideas/<id>.json`
with `body`, `deeper`, `heads`, `card` text and `claims` (each claim has `text`, `certainty`
and `sources`, or `positions` each with `label`, `text`, `sources`). Source ids point at
entries in `content/sources.json` and `content/sources/*.json`.

A review found statements whose cited source is weak (usually only Wikipedia or a blog for a
scholarly, rabbinic, patristic or archaeological point) or wrong (the source does not say it).
Your job: give each one a source a reader can open and that really says it, or make the text
say only what its sources support.

## Where you work

Your own git worktree (the prompt names it). Run every command from its root, with absolute
paths. Never touch another worktree or the main checkout. Commit in your worktree when done
(one commit for the chunk, message below). Do not push.

## The tool

- `npm run -s idea-check -- list --pass 3 --book <book>` prints the open findings for a book as
  JSON: `ref`, `where` (the field), `statement`, `claim` (index into `claims`, or null),
  `note` (what is weak), `suggestedSource` (a lead, not a citation), `suggestedSourceExistingId`
  (often just the weak source already cited: ignore it unless it truly fits), `current` (the
  text now) and `possiblyStale` (the field changed since the review: read the current text and
  judge whether the finding still applies).
- When a finding is handled: `npm run -s idea-check -- mark <ref> --pass 3 --action fixed|kept|stale --note "..."`.
  - `fixed`: you changed a claim's sources and/or the text. The note says what changed and
    names each new source id and what you saw on its page ("opened on Sefaria: Bava Batra 15a
    says Moses wrote Job").
  - `kept`: the current source is fine after all (you opened it and it does say this, and it
    is a fair kind of source for the point), with why.
  - `stale`: later edits already removed or fixed the statement.
- A finding may also be in other passes (`passes`). Mark only pass 3. Pass 5 (unsourced) waits
  for another item; do not mark it.

## How to fix one

1. Read the whole idea file and the finding. Work out exactly what the statement claims.
2. Find a source a reader can open, of the right kind for the point:
   - rabbinic and Jewish texts: Sefaria (sefaria.org), the Jewish Encyclopedia (jewishencyclopedia.com)
   - church fathers: New Advent (newadvent.org/fathers), CCEL (ccel.org)
   - public-domain commentators (Calvin, Keil-Delitzsch, Gill, Henry, Ellicott, Barnes, Meyer,
     Lightfoot, Cambridge Bible...): biblehub.com/commentaries, ccel.org, studylight.org
   - Hebrew and Greek words: biblehub.com Strong's pages, or the NET Bible notes (netbible.org or biblia.com)
   - classical and ancient writers (Josephus, Herodotus, Tacitus...): Perseus (perseus.tufts.edu),
     penelope.uchicago.edu, sacred-texts or CCEL; Josephus on PACE or Gutenberg
   - artefacts, archaeology, history: museum pages (British Museum, Israel Museum, the Met,
     Louvre), university pages, Britannica, the Bible Odyssey (bibleodyssey.org)
   - church teaching: the church's own catechism or document page
   A book you cannot open online (an Anchor Bible or Word commentary, a monograph) is never
   cited, however good. Find an openable source that says the same, or soften the text.
3. Open it with WebFetch and confirm it says what the statement says. Never cite from memory,
   never cite a page you did not open, never invent a citation, an author, a page number or a
   URL. If a page will not load, try another; do not cite it.
4. Reuse an existing id if the source is already in Myrtle: `grep -rn '"url"' content/sources.json content/sources/ | grep <domain-or-path>`.
   Otherwise add an entry to `content/sources/<book>.json` (create the file as a JSON array if
   the book has none) in the same shape as the others there, for example:
   `{"id": "keil-delitzsch-1-samuel-26", "title": "Biblical Commentary on the Old Testament: 1 Samuel 26", "author": "Carl Friedrich Keil and Franz Delitzsch", "year": "1857–1878", "publisher": "BibleHub", "url": "https://biblehub.com/commentaries/kad/1_samuel/26.htm", "accessed": "2026-12-15", "type": "primary", "license": "Public domain"}`.
   Ids are kebab-case and unique across all sources files. `type` is one of the values already
   used in the file (look). License: "Public domain", or "Copyright; cited, not copied".
5. Put the id into the right claim's `sources` (or the right position's). Keep a Wikipedia id
   alongside if it still helps; drop a source that does not say the thing (a wrong source).
6. If no openable source supports the statement as worded, change the words (the `where`
   field, and the claim if it repeats the point) so they say only what the sources you opened
   support, or attribute it ("some scholars", "Jewish tradition holds"). Say what scholars
   debate in a plain clause where it is debated. Keep Myrtle's voice: short plain sentences,
   no jargon, the reader decides.
7. If the statement sits in `body`, `deeper` or `heads` with no claim behind it (`claim` null)
   and is in pass 3, attach the source to the claim that covers the point if there is one;
   otherwise add a claim (`text`, `certainty` one of the values used in the file, `sources`).

## Rules

- Never quote the Bible from memory. Every quote comes from `npm run -s verse -- "Gen 12:1-3"`
  (BSB) and must match word for word. You will rarely need one here.
- A source on a debated claim's position must back that position. Read which side the
  commentator takes before you put it there (Kirkpatrick on Psalm 88 says the singers were
  wrongly identified with the sages, so he backs "a different Heman", not "the same man").
- When you soften or reword, every clause left must be said by a page you opened. Drop a
  clause no cited page says ("led a raid from the Negev").
- A source entry's `author` and `year` come from the page you opened. If the page names no
  author (many biblehub Cambridge Bible and Ellicott pages don't), use the series name.
- A claim's `certainty` matches what its sources say: a reading they offer only as possible is
  `speculative` (or `debated`, with positions), never `consensus`.
- Content keeps `"status": "draft"`. Never change it.
- Change only what the finding needs. Do not rewrite other paragraphs or other ideas.
- No em dashes in reader text. Plain words.
- Run `npm run -s validate` after each book; it must end with no errors. Fix what it reports.
- At the end of your chunk run `npx prettier --write` on the files you changed, then
  `git add content docs/idea-check` and commit with a message like
  `Key-idea check pass 3, <first book> to <last book>: <a few of the real changes in plain words, e.g. Bava Batra 15a on Sefaria for who wrote Job, Keil-Delitzsch for the two tellings> (idea-check-apply)` and a blank line then
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. The pre-commit hook runs
  checks; if it fails, fix the cause and commit again (never --no-verify).
- Work through every finding in your chunk. If you run out of room, commit what is done and
  say which refs are left.

## Your report

Reply with: the commit hash, counts (fixed / kept / stale), the refs left unmarked if any, new
source ids added, and any finding where you were unsure. Keep it short.
