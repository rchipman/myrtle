# Content files and their schemas

What the content folder holds, how each file is checked, and what the build
does with it. Myrtle's content is JSON files in `content/`, every one parsed
against a zod schema; pages are views over the same graph of people, places,
objects, themes, books and key ideas.

Source files: `src/lib/content/schema.ts` (every schema),
`src/lib/content/load.ts` (the folder map, loading, the snapshot),
`src/lib/content/enums.ts` (shared value lists),
`scripts/validate/validate.ts` (the cross-file checks), and
`scripts/content/snapshot.ts` (the build snapshot).

## Where each file lives

The folder map is the header comment of `load.ts`; read it for the full list.
The main shapes:

- `content/people/`, `places/`, `objects/`, `themes/`: one `Entity` per file,
  a discriminated union on `kind` (`person`, `place`, `object`, `theme`).
  Every entity has a one-line `summary` (10 to 220 characters), aliases,
  `claims`, `tags`, a `status` and an optional `sheet`.
- `content/books/<book>/`: `book.json`, then `ideas/`, `quizzes/`, `chapters/`
  (chapter quizzes, each with a two-sentence `summary` of its chapter,
  shown above the Bible text; validate fails without one), `map.json` (the book's events on the Atlas) and
  `reception.json` (Through the ages). A book's `arcs` are its parts, each
  set in the book's `storyPlace` era or its own `era`. An era page's How it
  unfolds takes every part of the story books (law, history, the gospels and
  Acts) and the parts marked `story: true` (a prophet's part that narrates
  the era's events), sorted by each part's `when`, a year
  (`src/lib/content/era-timeline.ts`); validate requires `when` on every part
  on a dated era's timeline.
- `content/era-doors.json`: the words of each era's front door (`eras`) and of
  the Bible timeline at `/eras` that lists them (`timeline`).
- `content/four-gospels.json`: the hub at `/four-gospels` and its
  `differences`, each a page of its own at `/four-gospels/<id>`. `search` is
  that page's title in search results (52 characters at most) and `picture` an
  optional sketch. A did-you-know's `from` points at the page, never at a hash.
- `content/paths/`, `journeys/`, `deep-dives/`: the Path engine's sessions, the
  Atlas routes and the long essays.
  A stop with `cardPictures` shows a picture on each idea card past the first:
  the slot in `content/art/ideas.json` whose `paragraph` is that card's.
- `content/journey/stations.json` and `awards.json`: the rules the progress
  store is read against (see `progress-store.md`).
- `content/art/*.json`: manifests of pictures (portraits, scenes, card tiles,
  book, chapter and idea art). A chapter picture may carry `verses`, the
  `[first, last]` verses of the chapter its scene shows: a passage read is
  given the picture of the chapter it starts in only where their verses
  meet, and one with no `verses` only where the passage starts the chapter
  (passageChapterArt in `src/lib/chapter-art.ts`). A Path's reading card takes
  its chapter's picture whatever its verses, except on the stops in
  `WRONG_PICTURES` there (readingCardArt).
- `content/sources.json` and `content/sources/*.json`: every source, merged
  into one list. A claim or stat names a source by id, and the id must exist.
- `content/event-sheets/<event id>.json`: a world event's one sheet
  (`EventSheet`). Its `people` feed the side rail, and validate fails a sheet
  whose prose names a Bible person not in that list
  (`src/lib/content/named-people.ts` says which names it can tell apart); a
  name that means someone else goes in `notPeople`.

## Evidence rules live in the schema

- A `Claim` has a certainty: `scripture`, `consensus`, `debated`, `tradition`
  or `speculative`. A scripture claim must cite passages (`refs`); every other
  level must cite at least one source; a debated claim must list at least two
  positions, each with its own sources.
- A `Source` needs an id, title, author, a URL, an access date and a type
  (`primary`, `scholarly`, `museum`, `reference`).
- Years are integers, negative for BC, and there is no year 0.
- An entity's `sheet` carries its one-sheet prose by section, a hover line per
  section (3 to 36 characters), quick facts (one to three per section, each
  sourced, value 14 characters at most), a callout per section (20 to 420
  characters) and figures. Facts join a section through the claim's `section`.
- Every item has `status: draft | approved`. `isVisible` shows drafts while
  `SHOW_DRAFTS` (`src/lib/drafts.ts`) is on, which it is now.

## Loading

`loadContent` reads every file, parses it, and collects problems as `Issue`
records rather than throwing, so the validator reports them all at once. The
app calls `loadContentOrThrow`, which fails with the error count. A bad file
therefore stops a build, not just one page.

For speed, `npm run content:snapshot` (the `prebuild` step) writes the checked
content as one file, `.snapshot/content.json`. In production the server reads
that in about 25 ms instead of reading every file; the build's own pages read
it too, so a build and its server agree. Dev and tests load the live files.
After editing content, a dev server sees it at once; a production build needs
the snapshot rebuilt.

## What the validator adds

The schema checks one file. `npm run validate` (`scripts/validate/`) checks
across files, and fails on errors (`-- --strict` turns warnings into
failures):

- Every scripture reference parses and exists.
- Every quote is verbatim from its translation, with only whitespace and
  quotation style normalised. This is why a quote from outside the BSB goes
  in single quotes.
- Ids are unique; tags, sources, portraits, books and arcs resolve; card tiles
  point at real ideas and at images that exist.
- Every picture names an open licence; an artwork with nudity needs a swap
  that exists and has none.
- Original prose passes the style lint (`src/lib/content/style.ts`, from
  `docs/STYLE_GUIDE.md`).
- No narrator clip under `public/audio/paths` or `public/audio/names` ends
  in the voice model's burst of static (`scripts/validate/clip-tails.ts`,
  judged by `staticTail` in `scripts/audio/narration-clip.mjs`). Verdicts
  are kept by each clip's content hash in `node_modules/.cache/myrtle/`, so
  a run decodes only new or changed clips; the first run on a machine decodes
  them all, a few minutes. `npm run audio:clip-tails -- <path id>` fixes one.
- Every picture and clip content or data names (`/art/…`, `/audio/…`) is in
  git's index (`scripts/validate/media-tracked.ts`, from
  `scripts/check/media-tracked.mjs`, which pre-commit also runs): the shared
  exclude of slim worktrees skips them in `git add -A`; `git add -f` fixes it.
- A book's key idea has a title for each page of its deck
  (`scripts/validate/slide-titles.ts`): its own title on the first, one of
  `heads` for each `body` paragraph after it, and one of `deeperHeads` for
  each `deeper` paragraph, all of them or none (none shows "More to know").
  No two in an idea match.
- Every name in a path, a dive, their narration, or a key idea or quiz they link
  to (books and Beyond) has a glossary entry or a verdict in `docs/glossary-terms/verdicts.json` (`scripts/check/glossary-terms.ts`,
  `npm run check:glossary-terms`; `-- owed` lists the entries still to write).
- A path's narrator says each thing once (`scripts/validate/narration-repeats.ts`,
  warnings for the review agent, over `content/paths/narration/*.json`): no
  two lead-ins of a stop read the same verse; no phrase of 4 or more words in
  3 or more clips of one stop (a reference said as it is read aside); no
  phrase of 4 or more words opening or closing one kind of clip in more than
  a fifth of the path's stops (2 at least), a name or number standing for any
  and counting as a word, with two words of its own; no welcome sharing 6 or
  more words in a row with the stop's recap, which is read after it; and a
  path with world paragraphs has 4 to 6 `asides.world` lines to lead into
  them, taken in turn.
- A path's narration file holds the narrator's own lines; `scripts/audio/narrate.mjs`
  voices them with the page text it reads straight from the path. Per stop:
  `welcome`, `arcIntro`, `picture`, `leadIns` (by ref), `quizIntro`, `modeOffer` (the path's first stop only: its first sentence before the shared mode offer, said to a reader with no mode),
  `explorerRecap`, `spotlight`, `reflectStop`, `handoff`, and `art` (each
  slide picture's part, by its file, keyed `<stop>/art-<file>` when voiced;
  placed after its card's words by `src/lib/content/slide-pictures.ts`, its
  maker, note and sourced claims in `content/art/slide-art-claims.json`
  under the path's id, keyed `<stop> <file>`;
  a Go further's pictures too, told after More to know and after the
  passage as the sheet sets them, as an aside).
  The opening's `picture` line gives way where its picture has an `art`
  part. A painting tagged for nudity may have a second part in `art`, keyed
  by its swap's file, for a crop that leaves out what the whole work's part
  describes: the two then carry `modest`, and a reader hears the one for the
  picture they see. With no swap part, both hear the one. Per path: `award`,
  `arcAwards`, `asides` (`world`, `spotlight`: wordings taken in turn),
  `check`, `checkExplorer`, `review`, `reflectStop` (where a stop has none)
  and `further` (each idea's invitation into its Go further, by idea id; played on that idea's own further-N step, open to every reader).
  `src/lib/content/stop-narration.ts` says where each is heard. An idea's clip
  is one file played in pieces: a later slide's picture waits for its slide, so
  the part has a `start` and `end` in the file, cut in the silence before a
  slide's first word by the clip's word timings (`slideCuts`). A last road
  stop's `handoff` is not voiced (the award is said there), nor the path's
  `reflectStop` when every stop has its own. `scripts/audio/narration-keys.ts`
  (run under `--conditions=react-server`; validate and `narrate.mjs lines` call
  it) builds each stop's script as its page does and names voiced clips no
  stop plays (`--prune` drops them), quote cards no lead-in reads, and idea
  clips whose word light matches under 80% of the page's words.
- Questions read aloud have one manifest, `questions`, for every place that asks
  one: `narrate.mjs` with `questions` voices each quiz question (`<quiz>/<q>-ask`,
  its choices with it, and `-why`) and the shared lines of
  `content/quiz-lines.json` (the nudges, the warm words, "1 of 3") into
  `public/audio/questions/`; `scripts/audio/question-lines.mjs` writes the
  lines. `scripts/validate/question-clips.ts` fails a clip whose words are no
  longer its question's, and a line with no clip unless
  `data/audio/questions-waiting.json` names it with why it waits: until it is
  voiced that question is quiet. `scripts/audio/listen.py questions` hears the
  clips against their text.
- A deep dive in sittings names its weaving's `dye`, and each sitting its
  `sign`, from `src/lib/weaving.ts`; validate fails on a dive without them.
- A deep dive's narration file (`content/deep-dives/narration/<dive>.json`)
  holds the narrator's own lines too: per sitting `welcome` and `close`; per
  section an optional `intro`, `inserts` (a lead by the insert's index:
  required for primary sources, the dating chart, the family tree and the
  gallery), `timeline`, `views`, `leadIns` (by ref) and `quizIntro`; and
  `art`, a description per picture file by its src (a sketch, a painting and
  its swap each have their own). `scripts/audio/dive-lines.mjs` lists every
  clip in heard order, the page's text read word for word around them, and
  marks where a Bible reading plays (`plays`) and where the narrator waits
  (`waits`: answers or play). `narrate.mjs` voices it as `dive-<dive>` into
  `public/audio/dives/<dive>/` (manifest `data/audio/narration/dive-<dive>.json`,
  which `narration-keys.ts` leaves to the dive's player; each clip's `v` is
  its audio's version, the `?v` the players ask by, `clip-versions.mjs`);
  `scripts/audio/dive-narration-script.mjs` writes its script for Rob. A
  papyrus's numeral is said as a number (`spoken.mjs`: Anastasi Five), a
  king's as an ordinal. The clip-tails check covers `public/audio/dives`.
  The sitting page plays it: `diveScript` (`src/lib/content/dive-narration.ts`)
  turns the heard order into `stop-narration.ts`'s parts (its `Said` takes
  `dive:<key>`, the block on the page that carries `data-said`; a clip may
  carry `modest`, its picture's nudity view, and `near`, the block a caption
  leads into), and `DiveNarrator` plays them.

## Changing a schema

Update the zod type, the loader's folder map and `Content` type if the file is
new, the validator if it needs a cross-file check, and any content that no
longer parses. Prefer an optional field with a default over a new required one,
so the files that are already written still load. Run `npm run validate`.
