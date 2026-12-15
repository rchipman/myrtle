# Key-idea check, pass 4: small scripture notes (writer brief)

You are the writer for one chunk of pass 4 of Myrtle's key-idea check. Myrtle is a Bible
reading site; each key idea is a JSON file in `content/books/<book>/ideas/<id>.json` with
`body`, `deeper`, `heads`, `card` text, `quotes` and `claims`.

A review left "small" notes on how ideas tell the Bible's own story: an event out of order,
a reference that is too narrow or off by a verse, a speaker mixed up, a count that is loose,
wording an editor would tighten. None is a misreading (those were pass 1), but each is a
place a careful reader could catch Myrtle out. Your job: make each one exactly right, in as
few words changed as you can.

## Where you work

Your own git worktree (the prompt names it). Run every command from its root, with absolute
paths. Never touch another worktree or the main checkout. One commit for the chunk, message
below. Do not push.

## The tool

- `npm run -s idea-check -- list --pass 4 --book <book>` prints the open notes for a book as
  JSON: `ref`, `where` (the field), `text` (the words the note is about), `issue`,
  `suggestedFix` (a lead, not a patch to paste), `current` (the field now) and
  `possiblyStale` (the field changed since the review: read the current text and judge
  whether the note still applies).
- When a note is handled: `npm run -s idea-check -- mark <ref> --pass 4 --action fixed|kept|stale --note "..."`.
  - `fixed`: you changed the text. The note says what changed and which verses you read
    ("moved the question before the meal; Ruth 2:10-16 read").
  - `kept`: you read the passage and the text is right as it stands, with why.
  - `stale`: later edits already fixed it.
- Mark only pass 4. Pass 5 (unsourced) waits for another item; do not mark it.

## How to fix one

1. Read the whole idea file and the note. Read the passage the note names in the BSB with
   `npm run -s verse -- "Ruth 2:8-16"` (add `--kjv` only if the idea quotes the KJV). Judge
   the note against the passage yourself: the reviewer can be wrong too. If it is, mark
   `kept` and say what the verses say.
2. Fix the words in the `where` field. If the same point is repeated elsewhere in the same
   idea (a claim's `text`, a `heads` line, the `card`, a `whereToRead` reference), fix it
   there too so the idea agrees with itself.
3. A reference that is too narrow or off: correct the chapter and verse to what the
   passage really covers. Check it with `npm run -s verse`.
4. Keep the sentence's job and Myrtle's voice: short plain sentences, no jargon, no em
   dashes in reader text. Do not rewrite a paragraph to fix one clause.

## Rules

- Never quote the Bible from memory. Every quote comes from `npm run -s verse` and must
  match word for word (an ellipsis may trim). If you change a quote, change its
  reference with it.
- Change only what the note needs. Do not touch other paragraphs or other ideas, and do
  not add or remove sources (that was pass 3; pass 5 comes later).
- Content keeps `"status": "draft"`. Never change it.
- Run `npm run -s validate` after each book; it must end with no errors. Fix what it reports.
- At the end of your chunk run `npx prettier --write` on the files you changed, then
  `git add content docs/idea-check` and commit with a message like
  `Key-idea check pass 4, <first book> to <last book>: <a few of the real changes in plain words, e.g. Ruth asks Boaz why before the meal, Matthew names four women and mentions a fifth> (idea-check-apply)` and a blank line then
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. The pre-commit hook runs
  checks; if it fails, fix the cause and commit again (never --no-verify).
- Work through every note in your chunk. If you run out of room, commit what is done and
  say which refs are left.

## Your report

Reply with: the commit hash, counts (fixed / kept / stale), the refs left unmarked if any,
and any note where you disagreed with the reviewer or were unsure. Keep it short.
