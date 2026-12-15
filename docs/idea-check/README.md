# Key-idea check

Rob asked (Dec 11) for every key idea to be checked for accuracy to Scripture and to other sources, and for each idea to list the sources it uses beyond the Bible. This folder holds the findings, one book at a time in Bible order. Nothing in `content/` was changed.

All 66 books are checked (736 ideas).

## How each idea was checked

1. **Mechanically, all 736 ideas at once.** Every quote was compared with the BSB text of its reference, and every reference in quotes, `whereToRead` and `claims` was parsed and checked to exist. Every claim's source id was looked up in the sources list. Result: all quotes match, all references are valid, every source id exists, and every non-scripture claim has at least one source. One thing to look at, likely deliberate: 14 ideas quote a verse a second time, as part of a longer quote on another page (Gen: binding-of-isaac, flood-and-covenant, babel; Mark: baptized-and-named, king-on-a-colt, who-do-you-say, follow-me, gethsemane, house-of-prayer, suffering-messiah, greatness-is-serving; Rom: not-ashamed, love-and-authorities; Ruth: night-at-the-threshing-floor). These are not counted as flags.
2. **By reading, one book at a time.** Claude read each idea's card, body, deeper paragraphs and claims against the passages they cite (and others they name), then listed every statement that rests on something outside the Bible: history, archaeology, dates, authorship, Hebrew and Greek word meanings, tradition, scholarship, later theology. For each it records whether a claim with a source covers it, whether it is accurate and widely held or disputed, whether the idea labels it fairly, and whether the cited source is the right kind of source. Where a source is missing or weak it suggests one: an id already on the sources page where one fits, otherwise a named, well-known reference work. No citation was made up; where no source came to mind with confidence, the finding says so.

Each book has a readable `<book>.md` (flags and suggested fixes; sound, sourced statements are counted, not listed) and a `<book>.json` with every idea, its fingerprint (a hash of its current text, so a later edit shows which findings may be stale), every outside-the-Bible statement found and every flag.

Severity: **fix** means a reader would be misinformed; **small** means imprecise, a too-narrow reference, or wording an editor would tighten. Suggested sources are leads to check, not citations to paste in: open each one before adding it, as `docs/CONTENT_BRIEF.md` asks.

## Are sources linked to each idea?

**In the data, yes.** Ideas have no separate sources field, but every entry in an idea's `claims` lists the ids of its sources (`"sources": ["talmud-yevamot-76b"]`), and those ids are the same entries the site's Sources page (`/sources`) lists (`content/sources.json` plus `content/sources/*.json`). Every non-scripture claim has at least one. So each idea's sources can already be read straight off its claims, with no format change.

**On screen, only partly.**

- The idea's own page (`/read/<book>/<idea>`) shows its claims under "Evidence" and, below them, one combined Sources list linking out to each source's website. The claims show no mark saying which source backs which claim, and the list does not link to the source's entry on the Sources page.
- The card reader (`/read/<book>/open/<idea>`), the main way ideas are read, shows no sources at all; it links to the idea's page as "read more".
- The Sources page gives every source an anchor (`#source-<id>`) and lists the pages that cite it, so the link from a source back to its ideas exists; the link from an idea to its sources' entries does not.
- What the data cannot show: statements in `body` and `deeper` that rest on outside facts but have no claim behind them. These are the "No source" counts below.

**Proposed change (not made):**

1. **Cite inline in the prose with the existing footnote format.** One-sheets, people, places and themes already cite sources in their text as `[^source-id]` right after the words a source supports (`src/lib/content/footnotes.ts`), and the page numbers them as superscripts. Allowing the same in an idea's `body` and `deeper` paragraphs covers the unsourced statements without a new field, and the ids still point at the Sources page entries. Each "no source" finding here names the paragraph and, where one exists, the source id to cite.
2. **Number the Evidence list.** On the idea's page, pass footnote numbers to each claim (`ClaimLine` already accepts `notes`, as one-sheets use it) so every claim and debated position shows which sources back it, and number the Sources list to match.
3. **Link each source to its Sources page entry** (`/sources#source-<id>`) as well as to its website, so a reader can see what else cites it.
4. **Add a short "Sources" page at the end of the card reader**, listing the idea's sources, so readers who never open the full page still see them.
5. Have `npm run validate` warn when an idea's `body` or `deeper` names a date, a scholar, a tradition or a Hebrew or Greek word without either an inline cite or a matching claim. This is a heuristic and would need tuning.

New sources suggested in these findings are marked "new source"; ones already on the Sources page are given by id.

## Books

**Totals (still open):** 736 ideas checked; scripture 20 fix and 268 small; 2693 statements beyond the Bible, of which 913 have no source, 46 are inaccurate, 102 are labelled wrongly and 390 rest on a weak or wrong source. A finding stops counting once its fix is made and a second agent has verified it (`npm run idea-check -- totals`).

| Book | Status | Ideas | Scripture fix / small | Beyond the Bible | No source | Inaccurate | Label | Weak source |
|---|---|---|---|---|---|---|---|---|
| [Genesis](genesis.md) | done | 17 | 0 / 5 | 57 | 21 | 1 | 1 | 17 |
| [Exodus](exodus.md) | done | 15 | 1 / 7 | 33 | 17 | 1 | 1 | 0 |
| [Leviticus](leviticus.md) | done | 13 | 0 / 7 | 33 | 15 | 1 | 2 | 6 |
| [Numbers](numbers.md) | done | 15 | 0 / 4 | 28 | 10 | 2 | 4 | 4 |
| [Deuteronomy](deuteronomy.md) | done | 15 | 2 / 5 | 28 | 6 | 1 | 1 | 2 |
| [Joshua](joshua.md) | done | 16 | 0 / 9 | 50 | 13 | 1 | 0 | 17 |
| [Judges](judges.md) | done | 16 | 0 / 9 | 52 | 28 | 0 | 1 | 13 |
| [Ruth](ruth.md) | done | 10 | 0 / 5 | 35 | 12 | 2 | 0 | 5 |
| [1 Samuel](1-samuel.md) | done | 17 | 2 / 7 | 55 | 18 | 1 | 3 | 14 |
| [2 Samuel](2-samuel.md) | done | 15 | 1 / 4 | 22 | 3 | 0 | 1 | 6 |
| [1 Kings](1-kings.md) | done | 17 | 1 / 3 | 65 | 20 | 0 | 1 | 12 |
| [2 Kings](2-kings.md) | done | 17 | 2 / 3 | 74 | 26 | 1 | 3 | 11 |
| [1 Chronicles](1-chronicles.md) | done | 16 | 0 / 7 | 52 | 33 | 1 | 2 | 5 |
| [2 Chronicles](2-chronicles.md) | done | 15 | 1 / 7 | 43 | 15 | 0 | 1 | 4 |
| [Ezra](ezra.md) | done | 10 | 0 / 10 | 41 | 17 | 0 | 4 | 4 |
| [Nehemiah](nehemiah.md) | done | 11 | 0 / 3 | 27 | 15 | 0 | 0 | 6 |
| [Esther](esther.md) | done | 11 | 0 / 1 | 43 | 15 | 0 | 1 | 7 |
| [Job](job.md) | done | 16 | 1 / 3 | 53 | 31 | 4 | 4 | 6 |
| [Psalms](psalms.md) | done | 17 | 1 / 6 | 79 | 38 | 2 | 6 | 14 |
| [Proverbs](proverbs.md) | done | 15 | 0 / 5 | 63 | 27 | 0 | 3 | 7 |
| [Ecclesiastes](ecclesiastes.md) | done | 13 | 0 / 5 | 54 | 20 | 0 | 1 | 12 |
| [Song of Songs](song-of-songs.md) | done | 9 | 0 / 6 | 33 | 11 | 0 | 0 | 4 |
| [Isaiah](isaiah.md) | done | 16 | 0 / 8 | 66 | 6 | 2 | 5 | 6 |
| [Jeremiah](jeremiah.md) | done | 16 | 0 / 3 | 79 | 2 | 1 | 1 | 15 |
| [Lamentations](lamentations.md) | done | 8 | 1 / 4 | 39 | 15 | 2 | 3 | 4 |
| [Ezekiel](ezekiel.md) | done | 16 | 1 / 9 | 60 | 38 | 1 | 4 | 7 |
| [Daniel](daniel.md) | done | 13 | 0 / 7 | 44 | 1 | 0 | 2 | 1 |
| [Hosea](hosea.md) | done | 10 | 1 / 10 | 49 | 10 | 1 | 2 | 26 |
| [Joel](joel.md) | done | 8 | 0 / 4 | 30 | 8 | 0 | 2 | 4 |
| [Amos](amos.md) | done | 9 | 0 / 6 | 36 | 8 | 2 | 4 | 5 |
| [Obadiah](obadiah.md) | done | 5 | 1 / 2 | 19 | 4 | 0 | 0 | 2 |
| [Jonah](jonah.md) | done | 5 | 0 / 1 | 13 | 2 | 0 | 0 | 0 |
| [Micah](micah.md) | done | 8 | 0 / 3 | 38 | 8 | 2 | 1 | 2 |
| [Nahum](nahum.md) | done | 6 | 0 / 2 | 24 | 7 | 0 | 1 | 2 |
| [Habakkuk](habakkuk.md) | done | 7 | 0 / 3 | 30 | 15 | 1 | 2 | 0 |
| [Zephaniah](zephaniah.md) | done | 6 | 0 / 3 | 16 | 8 | 0 | 0 | 0 |
| [Haggai](haggai.md) | done | 5 | 0 / 4 | 26 | 8 | 0 | 0 | 3 |
| [Zechariah](zechariah.md) | done | 13 | 0 / 4 | 29 | 3 | 0 | 1 | 3 |
| [Malachi](malachi.md) | done | 6 | 1 / 2 | 40 | 17 | 0 | 0 | 6 |
| [Matthew](matthew.md) | done | 16 | 0 / 2 | 61 | 17 | 1 | 1 | 5 |
| [Mark](mark.md) | done | 16 | 0 / 4 | 50 | 21 | 1 | 1 | 11 |
| [Luke](luke.md) | done | 16 | 0 / 5 | 56 | 12 | 1 | 3 | 6 |
| [John](john.md) | done | 16 | 0 / 4 | 53 | 6 | 0 | 4 | 2 |
| [Acts](acts.md) | done | 17 | 1 / 10 | 66 | 33 | 0 | 2 | 8 |
| [Romans](romans.md) | done | 16 | 0 / 4 | 81 | 22 | 0 | 1 | 9 |
| [1 Corinthians](1-corinthians.md) | done | 15 | 0 / 7 | 52 | 21 | 1 | 2 | 3 |
| [2 Corinthians](2-corinthians.md) | done | 14 | 0 / 6 | 69 | 35 | 0 | 3 | 9 |
| [Galatians](galatians.md) | done | 9 | 0 / 2 | 29 | 9 | 0 | 2 | 4 |
| [Ephesians](ephesians.md) | done | 9 | 0 / 2 | 42 | 11 | 0 | 1 | 4 |
| [Philippians](philippians.md) | done | 8 | 0 / 1 | 31 | 8 | 3 | 2 | 6 |
| [Colossians](colossians.md) | done | 8 | 0 / 2 | 37 | 15 | 1 | 1 | 7 |
| [1 Thessalonians](1-thessalonians.md) | done | 8 | 0 / 0 | 33 | 7 | 0 | 1 | 5 |
| [2 Thessalonians](2-thessalonians.md) | done | 6 | 0 / 0 | 34 | 4 | 1 | 1 | 5 |
| [1 Timothy](1-timothy.md) | done | 8 | 0 / 3 | 45 | 16 | 1 | 1 | 9 |
| [2 Timothy](2-timothy.md) | done | 6 | 0 / 3 | 24 | 8 | 0 | 1 | 9 |
| [Titus](titus.md) | done | 6 | 0 / 2 | 23 | 5 | 2 | 2 | 3 |
| [Philemon](philemon.md) | done | 4 | 0 / 0 | 17 | 6 | 0 | 0 | 2 |
| [Hebrews](hebrews.md) | done | 12 | 0 / 1 | 39 | 15 | 1 | 2 | 6 |
| [James](james.md) | done | 8 | 0 / 0 | 22 | 8 | 0 | 0 | 2 |
| [1 Peter](1-peter.md) | done | 8 | 1 / 0 | 24 | 8 | 0 | 0 | 3 |
| [2 Peter](2-peter.md) | done | 5 | 0 / 1 | 22 | 8 | 1 | 2 | 3 |
| [1 John](1-john.md) | done | 8 | 0 / 2 | 19 | 6 | 1 | 0 | 2 |
| [2 John](2-john.md) | done | 3 | 0 / 1 | 10 | 4 | 0 | 0 | 1 |
| [3 John](3-john.md) | done | 3 | 0 / 0 | 10 | 3 | 0 | 0 | 0 |
| [Jude](jude.md) | done | 4 | 1 / 0 | 14 | 6 | 0 | 0 | 1 |
| [Revelation](revelation.md) | done | 14 | 0 / 10 | 72 | 28 | 1 | 1 | 3 |
