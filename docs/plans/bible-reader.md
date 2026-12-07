# Plan: the Bible, start to finish

Status: Rob's ask 2026-12-06 ("reading the bible start to finish with
different plans", "dashed underline tooltips", "chapter by chapter Xray like
Amazon with cast and locations, maps", "like study bible"). Proposal, for
review.

## What exists

- The full text of all 66 books, BSB and KJV, verse by verse in
  `data/bible/` (public domain), including the BSB's words of Jesus.
- Mention underlines and cards for tagged people, places, objects, concepts,
  measures, money, time, unusual words and dates (Read's idea cards).
- The Atlas, the engraved chart locator, journeys, glossary, deep dives.

## The reader

- `/bible/<book>/<chapter>`, in focus mode (full screen, controls at top and
  bottom, Reading Settings), BSB by default with KJV switchable.
- The same dashed underlines in the scripture text: every person and place
  named, plus Then & Now terms and dates. Tap one for its card.
- Built 2026-12-06 in focus mode (Rob: "full screen with fixed nav, you
  can slide out additional info"): fixed top bar (leave, chapter, BSB/KJV,
  settings) and bottom bar (previous, "In this chapter", next). The panel
  slides from the right on wide screens and up from the bottom on phones.
- Tie it together (Rob: "jump to path or atlas or other parts of the app
  where appropriate"): the panel links each chapter to its book in Read, our
  key ideas on it (from any book), the Path sessions that read it, Atlas
  journeys with a stop in it, and for each person or place we wrote, their
  deep dive, glossary entry and Atlas pin. These grow by themselves as the
  66 books are written.
- Marking a chapter read feeds progress, XP and streaks; a chapter read in a
  plan counts for the plan.

## Highlights, saved verses and notes

Rob's ask. Kept in the browser like progress (no accounts), carried by the
progress export and import.

- Built (verse-menu.tsx). A verse is a target: a hand and a faint wash on
  hover. Tap it, or drag across verses (mouse; whole verses, not words), and a small sheet opens: Play from here,
  Copy (since a tap no longer starts a text selection), four tones (gilt,
  sage, sky, rose; tokens.css, with an underline in high contrast), Save, or
  a note. While it is open, tapping another verse takes in every verse
  between, so a run of verses is one mark (Rob: contiguous verses).
- Tapping any verse of a kept run reopens it as it was: its range, tone and
  note, with Edit note and Remove (Rob, 2026-12-07). A dot after the first
  verse's number marks a kept run, filled when it has a note.
- Names, Then & Now chips and their cards keep their own clicks.
- Marks earn no XP and do not count as an active day.
- A "Saved" shelf on My Journey: highlights and notes in Bible order, with
  filters by book and tone, each opening the chapter at that verse.
- Highlights and notes also work on the verses quoted in Read's idea cards
  and Path sessions, since a quote is a verse range.
- Keyed by translation-neutral verse references, so switching BSB and KJV
  keeps them.

## X-ray, per chapter

A panel beside the text (a sheet on phones), like Kindle's X-Ray:

- **Cast:** everyone in the chapter, in order of appearance, with portrait
  (where we have one), one line on who they are, the verses they appear in,
  and links to their journey and deep dive.
- **Places:** a small engraved chart with every place in the chapter pinned,
  each with its certainty ring and a link into the Atlas.
- **Words and measures:** the chapter's Then & Now entries.
- **Events:** what happens, linked to the timeline.
- **Cross-references:** the passages this chapter echoes and quotes, and the
  ones that quote it (Jesus in the Old Testament links land here too).
- **Go deeper:** our key ideas, paths and deep dives that cover this chapter.

## Study notes

Our own, never copied from a commercial study Bible. Short notes on hard
verses, written like the rest of Myrtle's content: each a claim with its
certainty and source, views side by side where traditions differ. Written
book by book with M4, after the reader and X-ray work.

## Reading plans

- **Straight through**, Genesis to Revelation, at a pace the reader picks
  (1 year, 2 years, 90 days).
- **Chronological**: in the order things happened, the same order as The
  Whole Story path.
- **M'Cheyne** (1842, public domain): four chapters a day from two places,
  the whole Bible in a year with the New Testament and Psalms twice.
- **Short plans**: the Gospels in 30 days, the life of Moses in two weeks,
  Paul's letters in a month.
- A plan sets the day's chapters and drives the streak; missed days roll
  forward without guilt (encouragement, not penalties).

## Data

The X-ray needs to know who and where is in each verse. Nobody tags that by
hand for 31,000 verses: it comes from open datasets.

- **TIPNR** (Tyndale House): every person and place, with every verse they
  appear in. This is the import already proposed; it powers the cast,
  places and underlines in scripture.
- **OpenBible.info geocoding**: coordinates and confidence for the places.
- **OpenBible.info cross-references**: about 340,000 links between verses,
  ranked by votes (cross-references in the X-ray, keep only the strongest).
- Licences checked before each import and recorded in
  `data/third-party/<source>/SOURCE.md`, as for the BSB and Natural Earth.

## Order

1. Import TIPNR and OpenBible (people, places, coordinates,
   cross-references) as a complete index.
2. The chapter reader with underlines.
3. X-ray (cast, places map, words, cross-references, go deeper).
4. Highlights, saved verses and notes.
5. Reading plans and their progress.
6. Study notes, book by book with M4.

## Listening (read-along)

Streams a public-domain reading and lights each word as it is read; timings
are made with `scripts/audio/align.py` (BSB) and `align_librivox.py` (KJV)
and live in `data/audio/<translation>/`. Nothing is hosted.

- BSB: Bob Souer (openbible.com/audio/souer). Timing the 18 hydrated books.
- KJV: Michael Armenta's complete LibriVox reading (archive.org). In progress.
  Not used: openbible.com's own KJV (very dramatic, likely a computer voice,
  Rob 2026-12-07) and Alexander Scourby's (still under copyright).
- A woman's voice as an option for both (Rob, 2026-12-07). Found so far: no
  complete public-domain KJV read by a woman; openbible.com has BSB readings
  in folders named arabella and sophia, likely computer voices (to check by
  ear). If one is used, say plainly that it is a computer voice.
- Post-MVP, Spanish (Rob, 2026-12-07): a Spanish site with the Reina-Valera
  1909 (public domain) and its LibriVox reading, mostly by one reader
  ("Joyfull"), book by book, not yet complete. Same aligner (MMS covers
  Spanish).
