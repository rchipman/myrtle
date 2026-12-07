# Plan: card collection and milestone reviews

Status: agreed with Rob 2026-12-05; build after the idea cards and the card
faces (`KeyIdea.card`) merge, before the Path engine.

## Collecting
- One collectible card per key idea. It is collected once every question in
  the idea's quiz has been answered correctly; misses return in spaced review
  and the card is earned when they are answered right. (Stricter option, all
  right in one sitting, is a one-line switch.)
- Derived from the progress records (no new storage, no migration); export and
  import carry it.
- Card face: the idea's image (tile 1 of its sheet when one exists), title,
  book and arc, `card.summary`, and `quotes[card.quote]` verbatim with ref and
  translation. Tapping a collected card opens the idea.
- "Cards" shelf on My Journey, grouped by book, with a count ("12 of 58").
  Unearned cards show as quiet blank backs with the title.
- Earning a card uses the existing quiet celebration. In a Path session the
  card is the reward at the end of the Check step.

## Collecting while reading the Bible (Rob, 2026-12-07)

Rob: someone reading the Bible straight through should be able to collect
the idea cards as they go, optionally, so they never have to redo a book
they already read. And because an idea's quiz can ask about things the
chapter does not cover (a New Testament echo, a "go deeper" aside), the
idea is always read before its questions: never a cold quiz.

- The rule for a card does not change: every question in the idea's quiz
  answered right. What changes is where that can happen.
- **Key ideas here.** The reader's side panel lists every key idea whose
  `tags.passages` touch the chapter. Tapping one opens the idea in the
  panel (the chapter stays put), with "Collect the card" at its end, which
  runs its questions there. Reading it earns the usual read credit.
- **At the end of the passage.** When the last chapter an idea covers is
  finished (heard to the end or read through, as chapter credit counts it),
  a card back slides into the panel: "You just read The Jubilee. Collect
  the card?" It opens the idea first, then the questions. "Not now" leaves
  it on the shelf.
- **Ready to collect.** A card whose passages are all in finished chapters
  shows on the book's shelf and the book page as ready ("4 cards ready from
  chapters you've read"). Each opens its idea, then its questions. Derived
  from chapter records and idea passages: no new storage.
- **Optional.** A setting, "Offer idea cards as I read," turns the
  end-of-passage prompt off. The "Key ideas here" list stays. Nothing ever
  blocks the next chapter.
- **No double rewards.** The chapter keeps its chapter XP; the idea earns
  read XP once, however it was opened; questions earn first-try XP as they
  do now.

## Milestone reviews
- Triggered at milestones: a new journey station, every 10 cards collected, a
  book's cards complete, and the end of a Path era (e.g. Genesis to Mark).
- A short review (5 to 8 items) drawn only from cards the reader has
  collected, weighted to the weakest cards (lowest Leitner box, longest since
  last seen). Item shapes, all built from existing content, no new writing:
  1. Verse to card: show the card's verse, pick the idea it belongs to.
  2. Summary to verse: show the summary, pick its verse.
  3. A question from the idea's own quiz.
- Answers feed the same Leitner review records.
- **The review is a gate (Rob, 2026-12-05): passing it is how the reader
  progresses.** Until it is passed, the next journey station is not unlocked
  and the Path does not open the next session or era. Passing means at least
  80% right (tunable in the rules).
- What it never gates: free reading. Read, Atlas, Threads and Beyond stay
  open, every idea page and its quiz stay available, and a reader can still
  collect cards while a review waits (the spec: choices "never lock anything").
- A failed review is a lesson, not a wall: the cards behind the missed items
  are shown again (face and idea link), then the reader can retake at once
  with a fresh draw, weighted to the missed cards. No limit, no cooldown, no
  XP penalty.
- A card is never taken away. Reinforcement is shown instead: a card's gilt
  edge strengthens with each successful review (e.g. three steps), and a card
  that needs practice gets a quiet "review" mark.
- XP for passing a milestone review (rules in `src/lib/progress/rules.ts`),
  and the celebration names the milestone it marks.

## Tone (Rob, 2026-12-05)
Encouragement, never punishment: the app is happy the reader is learning.
See "Feedback tone" in `docs/STYLE_GUIDE.md`; every screen in this plan
follows it (an unpassed review is "Let's go over these once more", not a
fail).
