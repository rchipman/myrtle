# Guided reflections

Draft plan, 2026-12-13. MVP row 18. Rob's calls are marked (Rob).

## What the reader gets

- **Where:** at the end of each arc of a book (the `arcs` in
  `content/books/{book}/book.json`, 229 in all), at the end of each book, and in
  each path session. Nothing per chapter (Rob).
- **Guided or open (Rob):** when a set is offered, the reader chooses.
  - **Guided:** 5 questions for an arc or path session, 8 for a book (Rob),
    then one more open box, "Any other thoughts?", so 6 or 9 boxes in all (Rob).
  - **Open:** one blank page, with the arc's title and range at the top.
- **All optional (Rob):** any question can be left blank, and the whole set can
  be skipped. Reading on is never blocked.
- **Saved to the Journal,** dated. After a later read the reader can answer
  again; the new answer sits above the earlier ones, which are kept (Rob).
- **No right answers, no scoring.**

## How a question works (Rob, 2026-12-13)

Every question is a bridge, not a test (Rob: "clearly no right answers but
instead an invitation to think and reflect on what they read and how they can
apply or how it relates to their life or the world now"). The pattern follows
Discovery Bible Study (God, people, obey) and SOAP (observation, application):

1. **Anchor:** one true thing from the passage, said plainly, so the question
   reinforces what was just read. Never a quiz.
2. **Turn:** where that shows up now, in the reader's life or in the world.

Write them as **journal prompts** (Rob, 2026-12-13: "more like journal prompts
than a literature class or essay questions"): short, warm, one ask, often
"Write about a time…", "Who…?", "Name it." About 30 words at most. No
analysis of the text, no "why might the author…".

Each question carries one lens as its `step`:

- `god`: what this shows about God, and where the reader has met (or missed) that.
- `people`: what this shows about people, and where the reader sees it in themselves or others.
- `world`: where this still happens today. A reader unsure about faith can always answer these.
- `me`: one personal, concrete turn.
- `life`: the closing question; the existing bookmark or award `reflect` text where there is one.

An arc set mixes the lenses and ends on `life`; a book set has 8 and looks
back over the whole book. One question per set may stay curious about a
detail (a word, a silence), but it still turns to now.

- **Hard passages** turn to God or the world, never "where is this in your
  life". Name the difficulty honestly (Gen 22: moving and troubling) and invite
  the reader's own response.
- **Scholarly debates** stay on the book page as claims, not in reflections.

## Existing prompts fold in

- Where an arc ends on the same chapter as a bookmark arc in
  `content/journey/awards.json` (65 of the 77 do), the bookmark's `reflect`
  text becomes the arc's Life question, word for word.
- The book's award (`{book}-read`) `reflect` text becomes the book set's
  Life question.

## Awards: reflecting is optional (Rob, 2026-12-13)

- There are no bookmarks any more. The Explorer stamp is every chapter of the
  book read in Myrtle, nothing else; an arc is marked read the same way.
- **Explorer plus:** a reader who also answers any reflection on the book,
  guided or open, in 20 words or more, or writes 75 words across all the
  book's answers (Rob: "some reward for answering on average 10-15 words
  across the questions"), gets a small solid diamond inside the
  open diamond on the cover's bar (Rob, 2026-12-13: "more than... I dunno 25
  words?"; 20 is a couple of real sentences, so "Good chapter." does not
  count). Today that is any answer saved under the book's key or one of its
  arcs' (`book-{book}`, `book-{book}-{from}`), counted by `booksReflectedOn`
  with `REFLECT_WORDS` and `REFLECT_WORDS_ALL` in rules.ts. The guided cards must save under those
  keys too, so each guided answer counts on its own.
- Scholar seals (bronze, silver, gold) come from the book test alone.
- The 12 bookmark arcs that end mid-arc keep their own single reflection.

## Content files

`content/reflections/{book}/{arc id}.json` and `content/reflections/{book}/book.json`:

```json
{
  "book": "genesis",
  "arc": "abraham",
  "title": "Abraham",
  "range": "Gen 12:1-25:18",
  "status": "draft",
  "questions": [
    { "step": "me", "text": "…", "ref": "Gen 12:1-4" },
    { "step": "god", "text": "…" },
    { "step": "people", "text": "…" },
    { "step": "world", "text": "…" },
    { "step": "life", "text": "…", "from": "genesis-12-25" }
  ]
}
```

- `ref` is optional, a verse or range the question points at.
- `from` names the bookmark whose `reflect` text the Life question reuses.
- The book file has `"arc": "book"` and 8 questions.
- Path sessions: `content/reflections/paths/{path}.json`, keyed by session id,
  5 questions each; the session's existing `reflect` becomes its Life question.

## Writing rules

- Opus writes, a book at a time in quiz order, all marked draft.
- Plain words, short sentences, one question each, no leading answer inside.
- Hard-passages rule: name it once in plain words, no graphic detail.
- Never preachy, never assume the reader's faith: a seeker and a pastor should
  both find the Life question honest.

## Build steps

1. Format, plus Genesis and Ruth as samples (one long book, one short). Rob reads them.
   2026-12-13: rewritten as anchor-and-turn after Rob's first read.
2. Done 2026-12-13: the reflection card at arc end and book end (guided/open
   switch, optional boxes, the extra open box), saving to the Journal with
   dates. `src/components/bible/guided-reflection.tsx`, sets read by
   `src/lib/content/reflection-sets.ts`, specimen at /design/reflections.
   Keys: each question `book-{book}[-{from}]-q{n}`; the open page and "Any
   other thoughts?" share the plain key. An arc's set joins the bookmark arc
   ending on the same chapter (Genesis 25:19-36 joins the 26-36 bookmark);
   an arc with no bookmark gets a card without a stamp. One note is kept per
   key per day, so saving again the same day replaces and a later day stacks.
   Explorer plus counts each key's latest answer only.
3. Done 2026-12-13: Journal view, one panel per book or arc, each question
   with its answers newest first (the question is saved with the answer).
4. Done 2026-12-13: the other 64 books, written by two Opus agents in the
   journal-prompt tone (Rob kept it over a study-group rewrite), then every
   question checked against the BSB text by two more; quotes are BSB wording.
   1,617 questions, all draft. Next: path sessions.
