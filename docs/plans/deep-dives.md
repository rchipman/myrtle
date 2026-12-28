---
kind: plan
summary: The agreed deep-dive format, set with Rob 2026-12-18; Abraham is built to it and dives 2 to 10 follow it.
status: agreed
---

# Deep dives: the format

**Status:** agreed with Rob, 2026-12-18 (status deep-dive-format). Abraham is
the first dive built to it (abraham-dive-rebuild, abraham-dive-fixes). Dives 2
to 10 (deep-dives-top-10) wait on Rob's yes to Abraham. The top-10 list is in
status.yaml, not here.

## Goal

A dive is the 360 view of one person, place or idea, for the curious reader
who wants more than the key ideas. Rob: "a deep dive should take some time to
get through as the name implies", and "interesting and informative for the
curious reader who wants to learn more, not just a massive text dump no one
will read".

## The format

- **Length.** 45 to 60 minutes in 3 to 4 sittings, each 10 to 17 minutes and
  its own page (`/deep-dives/<id>/<sitting>`), with an overview at
  `/deep-dives/<id>`. About 5,000 to 7,000 words in all.
- **Story shape, like a path, where it fits.** The dive asks one question;
  each sitting asks its own and ends on a bridge into the next; the last ends
  on what the evidence shows (schema: `question`, `sittings[].question`,
  `sittings[].bridge`).
- **A 360 view.** Other faiths' and traditions' readings are in (Jewish,
  Christian, Muslim, and others where they belong), each told from its own
  sources, side by side, never ranked.
- **Evidence shown, not summed up.** Where a key idea says "scholars debate",
  the dive lays out the finds and the arguments with a source at each step,
  and marks how sure we are (`CertaintyBadge`).
- **Primary sources** in their own blocks: short excerpts of ancient texts.
- **A visual essay, magazine style.** Each sitting is one long scroll: a
  full-width opening picture, reading-width text broken by pictures, place
  photos, maps that open the Atlas, pull quotes, Did you know and Then & Now
  (in the margin on desktop, inline on a phone). No run of more than about
  three paragraphs (roughly 250 words) without something to look at, and
  layouts vary across a sitting: full-bleed picture, picture beside text, a
  two-column comparison for the readings, a gallery for art through time.
  The rule is in docs/design-system/RULES.md; validate warns on a bare run.
- **Interactive pieces where they explain better than words**: a route drawn
  step by step on the Atlas, a dating slider for the early and late
  arguments, a family tree that opens, the traditions side by side on one
  moment, a then-and-now place slider. Each is a reusable dive component with
  its line in PATTERNS.md (`DiveInsertView`, `DiveDating`, `DiveTree` so far);
  a new one is Rob's call through a Look.
- **Pictures.** Lots of them: public-domain art and place photos first, new
  sketches drawn where a dive needs them (Batch, Flash only), each logged in
  docs/plans/art-needed.md before it is made.
- **Short quizzes** along the way (Abraham carries them per section) and a
  Next at the end of each sitting. Questions test the history and the reading
  more than recall of the story.
- **The award** is the dive's weaving, below a book's award and above a card
  (dive-folio-look; its rule in RULES.md). Each dive's file names its `dye` and
  a `sign` for each sitting, from src/lib/weaving.ts; a new subject may need a
  new sign drawn there.
- **Not slides.** Slides and decks are paths; a dive is read.

## Open questions

- Narration (Watch mode, as on the paths): with the first dives or after?
  Not decided; no dive is narrated yet. Rob.

## The feel

Touchstones, for feel only (copy none of their layouts or art): Encarta 95, an
article you explore, with media, maps, sidebars and links to wander off into;
Motel of the Mysteries, the delight of artifacts examined, labelled diagrams
and finds with captions; National Geographic, big photography, maps and a
strong narrative voice. Every page rewards a dip in, and all of it is in
Myrtle's own look: its type, parchment and ink, the line-and-diamond, the
sketches. A dive's Look names these three so Rob can check it against them.

## Abraham, the test

Four sittings: the story (Genesis 11 to 25, the hard parts left in), the world
(Ur, Haran and Canaan; the evidence and the dating), the readings (Jewish,
Christian and Muslim Abraham, and the New Testament's use) and the legacy
(Hebron today, art through time, "father of many").

## How a dive is written

Opus at medium effort writes; a source and fact review and a fairness review
check it, and their fixes are verified. Dives ship marked draft (Rob is not the
scholarly gate).
