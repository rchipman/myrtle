# Explorer and Scholar modes, and the Journal

Rob, 2026-12-07:

> "two modes, explorer and scholar. Scholar is what we are working on now,
> progress locked by quizzes, explorer mode quizzes are optional all content
> is unlocked and progress is tracked by views (they landed on the page and
> spent more than 5-10 seconds perusing it, or explorations where they
> scrolled all content into view and spent enough time for the average
> person to read it all. Both modes can bookmark path steps, deep dives,
> ideas, or chapters of the bible. Both modes can take notes on any page or
> highlight 1 or more continuous verses in a chapter and add a reflection.
> Bookmarks and notes go in their journal which is accessible from the
> journey badge nav or the my journey page. You can switch modes anytime.
> Awards earned can be shared to social media. Notes / reflections always
> open as modals so they never take you away from what you were thinking
> exploring"

**Decided (Rob, 2026-12-07):**
- It is in the MVP and gets built now, with the books resuming between steps.
- New readers start in **Explorer**.
- Saving a page is **bookmarking**, so the book award stops being a
  bookmark. It becomes a **stamp and seal** (below).
- Explorer earns **its own awards**, so Scholar's bronze, silver and gold
  keep their meaning.

Everything here stays in the browser like the rest of progress
(`myrtle-progress`), so it needs no accounts and fits the MVP.

## 1. Two modes

The mode is a reader setting, stored with progress and switchable anytime
from the journey badge menu and My Journey. Switching changes no records,
only how they are read, so switching back loses nothing.

| | Scholar (today) | Explorer |
| --- | --- | --- |
| Locks | Path stops open at 80% of the stop before; the book test opens after every chapter quiz; station reviews gate the way on | Nothing is locked |
| Quizzes | Part of progress | Offered, never required; answers still count if taken |
| Progress from | Quizzes and read credit | Views and explorations (below) |
| Awards | The tiers as now (bronze, silver, gold) | Awards for exploring, kept apart from Scholar's |

**What we have today.** An idea earns read credit after 20 seconds on screen in
a focused tab (`READ_CREDIT_SECONDS`). Chapters are marked read by hand.

**Explorer's two measures.**
- A *view*: the page was on screen, focused, for 8 seconds.
- An *exploration*: every part of the page was scrolled into view, and the
  time spent reached the page's reading time (its words at about 200 a
  minute, capped at 10 minutes, with gaps of over 60 seconds not counted).

A view marks a page as seen. An exploration counts it as done. Both are new
timestamped records (`ExploreRecord`), so the rules stay derived and
mergeable as now.

## 1a. The old "guide me / explore" setting goes; "currently reading" replaces it

Rob, 2026-12-07: the welcome panel's "Guide me" and "Let me explore"
choice only changed the Continue pill (and hid one note), so it stops being a
setting.

- The welcome panel keeps the familiarity question and offers two plain
  actions: **Start The Whole Story** and **Look around**.
- **Currently reading** is worked out from progress, not stored as a
  setting. It is the most recent thing the reader is part way through:
  - a path, once two of its steps have been opened
  - a book's key ideas, once two of them have been read or viewed
  - a book of the Bible, once two of its chapters have been read
  - a deep dive, once two of its sections have been viewed

  Finishing something takes it off the list. Being derived, it merges
  across devices like the rest of progress, and it needs no new records
  beyond the views in section 1.
- **The floating Continue pill** shows only when there is something
  currently reading, and it links to the next unread page in it: "Continue:
  Exodus · The burning bush". Before that it stays hidden, so a reader who
  has only looked at a page or two sees nothing.
- My Journey can show the full list of what is currently being read, not
  just the latest.
- The "Return to step N" pill, shown after following a link out of a path
  step, stays as it is.

## 2. Bookmarks

Any path step, deep dive, key idea or Bible chapter can be bookmarked with
one tap, in either mode.

The award for finishing a book, called a bookmark until now, gets a new
name and look: the stamp and the seal (below). The code can keep its names.

## 2a. The book award: a stamp and a seal

Rob chose this on 2026-12-07.

- **Explorer earns the stamp: "you were there."** It is a passport stamp
  for the book, in plain ink with no tiers. It goes into a passport on My
  Journey, which has 66 spaces. Each book's stamp has its own motif and
  place, such as an ark for Genesis, a burning bush for Exodus, or a sheaf
  of grain for Ruth. It is not round, so it can't be mistaken for a
  medallion.
- **Scholar earns the seal: "you proved it."** It is a wax or clay seal
  (a bulla) in bronze, silver or gold, on today's tier rules.
- **A book with both** shows the seal pressed over its stamp.
- **One passport for both modes** (Rob liked the passport). Each book has a
  page. Exploring the book stamps its page and mastering it seals the page,
  so a Scholar who skipped exploring has a page with only the seal. Switching
  modes never empties the passport.
- **Visual design is Rob's call.** Nothing gets drawn until he describes or
  sketches it, or approves a proposal.

## 3. Notes and highlights

- **A note on any page.** It opens in a modal over the page, so the reader
  never leaves it. The page link and title are kept with the note.
- **Highlights in the Bible reader.** Select one verse or a continuous run
  of verses, pick a highlight color, and optionally add a reflection, also
  in a modal. The highlight shows in the chapter from then on.
- Notes and highlights are records too (`NoteRecord`, `HighlightRecord`).
  They are editable, so they are keyed by id with an `updated` time, and
  the newest copy wins when merging.

## 4. The Journal

A new page, /journal, reached from the journey badge menu and My Journey.
It holds:

- the reader's saves
- notes
- highlights with their reflections
- the existing book reflections
- answers to the guided reflections (MVP row 18, 5 questions per arc and path session, 8 per book): each answer is dated; reading the chapter again lets the reader add a new answer, shown above the earlier ones, which stay (Rob, 2026-12-13)

Each item can be filtered by kind and by book, and searched. Each item
links back to its page, and a highlight links to its verse. The journal
can be exported with the progress file.

## 5. Sharing awards

Every award gets a public share page, /share/award/<id>, with a generated
image (Next's `opengraph-image`) showing the award's art and name. Sharing
uses the phone's share sheet (`navigator.share`), with copy-link and
X/Facebook/Bluesky links as the fallback.

The share page names the award, never the reader: there is no account to
name. If a reader wants their name on it, they can type a name on the
share screen, and it goes only into that one link.

## Build order

1. Mode setting and Explorer's unlocks, and the view and exploration records
   and their rules (with tests).
2. Saves, and the Journal page.
3. Notes (modal), then verse highlights and reflections in the reader.
4. Share pages and images.

Each step is a commit with tests. Content work (the books) continues between
steps.
