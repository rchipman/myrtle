# Progress

**Working toward the MVP (docs/plans/mvp.md), set 2026-12-06.** Everything drafted ships in the first version. Rob reviews as he reads, and reader feedback shapes it after launch.

_Last updated 2026-12-05. M1 and the design-system redesign are approved. M2 is built and waiting for Rob's review._

## Done in M1

| Area | What | Where |
| --- | --- | --- |
| Design tokens | Four themes: Parchment, Ink, and a high-contrast version of each. Gold is used only for the logo flower and illuminated initials. Contrast is tested | `src/styles/tokens.css`, `tokens.test.ts` |
| Typography tokens | 7 size steps, leading, measure, faces (serif, legible, sans), scripture face, alignment, drop caps. Set with `data-read-*` attributes for the M2 panel | `src/app/globals.css`, `/design` → Reading tokens |
| Logo | Final marks: the full mark is the drop-cap composition and the small mark is "Apex". The M is outlined from the font, and the flower is dark gold on Ink. `npm run brand` exports `public/brand/*.svg`, `favicon.ico`, `icon.svg` (follows light/dark) and `apple-icon.png` | `src/components/myrtle/brand.tsx`, `scripts/assets/brand-icons.ts` |
| /design page | Brand marks, palette, type, drop caps (plain and illuminated), and every shared component with the real portraits: entity chips, idea card, quote block, certainty badges, sources list, map pin, locked and unlocked journey stations, quiz choice, collection shelf | `src/app/design/` (dev only) |
| App shell | Header with the four doors and My Journey, theme toggle, story ribbon, footer, skip link, home page, placeholder pages for each door | `src/app/(site)/`, `src/components/shell/` |
| Bible text | BSB and KJV imported from the official downloads (31,102 verses each), plus a checksummed, reproducible import | `data/bible/`, `scripts/import-bible.ts` |
| References | Parse, validate, expand and format references. Look up passages. Check quotes verbatim | `src/lib/bible/` |
| Content schema | Claims with certainty levels and sources, knowledge-graph tags, entities, books, arcs, key ideas, quizzes, portraits | `src/lib/content/schema.ts` |
| Validators | References, verbatim quotes, unique ids, links that resolve, certainty rules, style lint. Each rule has a test with a bad fixture | `scripts/validate/`, `npm run validate` |
| CI | Format, lint, typecheck, tests, validate, licenses and build; gitleaks over the full history; weekly dead-link check | `.github/workflows/` |
| Hooks | gitleaks pre-commit hook (`npm run hooks` once per clone) | `.githooks/pre-commit` |
| Docs | Style guide, decisions, third-party licenses | `docs/STYLE_GUIDE.md`, `docs/DECISIONS.md`, `THIRD_PARTY_LICENSES.md` |
| Hero scenes | All 10 scenes processed so their brushed edges fade into either theme. Opening screen on `/`: Abraham and the Sermon on the Mount crossfade with a slow Ken Burns behind the wordmark and "Guide me / Let me explore", with a Pause button and a still for reduced motion. On `/design`: the opening screen, an era-header band crop, and all 10 scenes in both themes | `content/art/scenes.json`, `scripts/assets/process-scenes.ts`, `src/components/myrtle/{scene,opening-scenes}.tsx` |
| About our sources | The five labels with examples and requirements, a worked "How do we know?" example, the citation policy, the Bible texts | `/about/sources` |

`npm run check` runs everything CI runs except the build. As of this commit: 101 tests pass, 0 validator errors, 0 license problems, and the build is clean.

## Done after M1: design system v1 (approved 2026-12-05)

| Area | What | Where |
| --- | --- | --- |
| Tokens | CSS and Tailwind theme generated from `docs/design-system/tokens.json`; stale-file test | `npm run tokens`, `src/styles/design-tokens.css` |
| Home | Hero (5/12 text, 7/12 rotating scene), Path card beside one Did you know? card, drop-cap intro, four preview doors | `src/app/(site)/page.tsx`, `src/components/home/` |
| Nav | Icons, hover hairline, My Journey as the ink CTA pill | `src/components/shell/nav-links.tsx` |
| Background decoration | Map band removed. Hero-only engraved chart flourish (Natural Earth eastern Mediterranean, compass rose, rhumb lines, "Mare Internum"), parchment grain (6%), sprig and ruled-heading dividers | `src/components/home/chart-flourish.tsx`, `npm run art:chart`, `src/components/myrtle/ornament.tsx`, `--grain` |
| Did you know? | New content type with validator checks | `content/did-you-know/` |
| Quiz checker | Claude Opus 5.5 checks each quiz answer against the BSB text of its `ref`; reports per book, a human decision for every question, cached re-runs, `--dry-run` cost estimate. Built and tested with a fake client; not run against the API yet (needs Rob's go-ahead: about $8.50 for all 262 questions) | `scripts/validate/quiz-llm.ts`, `npm run validate:quizzes`, `npm run quiz:decide`, `reports/quiz-llm/` |
| Then & Now in reading | Inline chips with a popover in idea prose (first mention per idea), `/reference/[id]` pages, a Did-you-know footer on idea pages chosen by passages and tags, dismissals remembered | `src/lib/then-now.ts`, `src/components/myrtle/then-now-chip.tsx`, `src/app/(site)/reference/[id]/`, `src/lib/did-you-know.ts` |
| Progress and journey (M2, draft) | Progress store in the browser with export and import; idea reads credited after 20 seconds; idea and book quizzes with feedback and passage; XP, 17 stations, streaks, 9 awards, review schedule; `/journey` page; quiet celebrations | `src/lib/progress/`, `src/components/progress/`, `/journey`, `content/journey/` |
| Idea cards (draft) | Each idea reads as cards: one per paragraph (first keeps the drop cap), each quote on its own card, then "Go further" (Where to read, Go deeper, Evidence). A swipeable deck with Previous / Next, "3 of 6" and arrow keys under md and in the Paged layout; a stack of cards otherwise. Up to 4 painted tiles per idea from `content/art/cards.json` (none yet), else a tagged portrait, never the same image twice. Reusable by the Path engine; specimens on `/design` | `src/components/myrtle/{idea-cards,card-deck}.tsx`, `src/lib/{idea-cards,card-art}.ts`, `content/art/cards.json` |
| Words of God and Jesus, key phrases (draft) | Words of Jesus from the BSB's own marks (1,991 verses), God's direct speech marked by hand in quotes, both in gold at weight 600; one bold key phrase per Whole Story idea; legend "Words of God and of Jesus are in gold." | `src/lib/{speech,emphasis}.ts`, `src/components/myrtle/{speech-text,prose-text}.tsx`, `scripts/import-bible.ts` |
| Read shelf (draft) | `/read` is one shelf of all 66 books in Bible order, as spines sized by chapters and grouped by genre, scrolling sideways. Written books are ink spines; the rest are quiet outlines. Taking one down slides it up and opens it full screen in focus mode (`/read/[book]/open`, top bar to put it back, bottom bar for previous/next and Start reading): author, audience, setting, date and earliest copies on the left, the short version and a timeline of its stories by part on the right, then, a page turn away (the bottom bar's main button turns the page, then becomes Start reading), a second spread of key players and places with round portraits, each opening focus reading where it first appears (`/read#mark` returns to its spine). Focus reading shows one card at a time, then Check your understanding one question at a time; the bottom bar carries the reader through both and on to the next idea. A hero picture and a portrait per context row, from openly licensed Commons works, credited under the spread (draft). New optional `context.manuscripts` claim, drafted for the four books | `src/components/myrtle/bookshelf.tsx`, `book-spread.tsx`, `src/app/(focus)/read/[book]/open/page.tsx`, `src/lib/content/shelf.ts`, `content/sources/manuscripts.json`, `content/art/books.json`, `book-art.tsx` |
| Card collection and milestone reviews (draft) | Collectible card faces (art, book and arc, summary, BSB verse, gilt edge 0–3, quiet "Ready for practice" mark) and ruled backs; a Cards shelf on `/journey` grouped by book; a gate note and `/journey/review`, one item at a time with "Try a fresh set" after a sitting below 80%; card and review celebrations (several new cards in one note, an import stays quiet); specimens on `/design` | `src/components/progress/{collectible-card.tsx,moments.ts}`, `src/lib/card-faces.ts`, `src/app/(focus)/journey/review/` |
| Path engine (draft) | `/path` is a full-screen road of the 16 pilot sessions over the antique chart, with a game-like corner (level, title, XP, avatar); each stop shows its cards and unlocks the next at 80%. `/path/[session]` shows one step at a time, like a card app: Where we are (with the era's scene), one screen per idea (its cards one at a time at every width), See it, Spotlight, Check (one question at a time: the session's quizzes plus up to 3 due questions from earlier sessions; a miss shows the verse and comes back once more; then the session's cards), Reflect and Next. Sessions and milestone reviews open full screen in focus mode (no site header, ribbon or footer; a way out, the progress and reading settings in a bar at the top). Context slides up from the bottom: Then & Now notes in sessions and entity chips everywhere open as bottom sheets. A progress bar sits at the top, with Back and Continue pinned at the bottom; Continue turns the cards first, then moves on. The step is kept in the URL hash. `/path`'s front door is a winding road over the antique chart: one stop per session, the chosen stop as a large medallion with its cards counted underneath (every question in its checks is a card), its people, places, objects and ideas fanning out around it sized by how much the stop is about them, Prev / Next, numbered stops and arrow keys that pan along the road, and Walk the path. A stop opens at 80% of the cards of the one before (or once anything is done there); collecting all of them masters it: a gold ring crowned with a gold flower. Path progress is derived from reads and answers, so anything done elsewhere counts. First-visit choice on home, "How you read" and "The Bible and you" on `/journey`, Continue pill, "Return to Session N" after a detour, a bridge on idea pages, "Go deeper" opened for readers new to the Bible. The validator keeps published sessions on published content and warns about ideas on no path | `src/lib/progress/path.ts`, `src/lib/prefs.ts`, `src/lib/path-return.ts`, `src/lib/content/paths.ts`, `src/lib/progress/stops.ts`, `src/lib/content/path-stops.ts`, `src/components/path/`, `src/app/(site)/path/`, `src/app/(focus)/path/` |

## Content awaiting review (`status: draft`)

Everything below is a draft, so production won't show it. Nothing is approved yet (242 draft files).

- **Books:** Genesis, Mark and Romans (16 key ideas each) and Ruth (10), each with a book page, arcs, an idea quiz per idea and a book quiz. That makes 58 ideas, 262 questions and 58 card summaries with a verbatim BSB verse.
- **The Whole Story path:** 16 pilot sessions (8 Genesis, 8 Mark) in `content/paths/whole-story.json`.
- **Journey:** 17 stations and 9 awards in `content/journey/`. Station XP values are placeholders. Since reviews now gate stations, collecting session 1's two cards already reaches Ur and opens a review. Decide if that is too early.
- **The rest:** people, places, themes, Then & Now entries, 8 Did-you-know cards, and sources.
- **Card verses to check:** `names-in-rome` uses Rom 16:22 (Tertius), because Phoebe's verse is too long for a card. `adam-and-christ` uses Rom 5:12, which carries only the Adam half. The wording about the empty tomb, the Last Supper, justification and election is deliberately neutral; check it.

To approve an item, change its `"status"` to `"approved"`, or tell me what to change.

## Needs me (Rob): M2 review

Nothing is pushed since the last push. The repo is at github.com/rchipman/myrtle (private). Each new clone needs `npm run hooks` once.

1. **Walk through M2** on `npm run dev`:
   - `/`: the first-visit choice, the Path card and the Continue pill.
   - `/path` and a session such as `/path/in-the-beginning`: step through it with Continue, take a detour, then "Return to Session 1". In Check, miss a question to see the verse and the "once more" round. In Supper and garden, open "Go deeper" and tap "high priest" to see a context sheet.
   - `/read/genesis/good-world`: idea cards, the quiz (collect the card) and the bridge to the path.
   - `/journey`: XP, stations, the review queue, the Cards shelf, and the reading preferences.
   - `/journey/review`: get a few wrong to see "Let's go over these once more", then pass.
   - `/design#cards`: card specimens.

   Screenshots from the agents' browser checks are in `scratchpad-cards/`.
2. **Copy to approve:**
   - "Four in five right opens the way"
   - "You've collected N cards"
   - "Before the next session, a short review of your cards"
   - "This is part of Session 1 of The Whole Story. Start the path here?"
   - "Not quite." (never "Wrong")
3. **Spend approvals:**
   - **Quiz checker run:** about $8.50 for all 262 questions (`npm run validate:quizzes`).
   - **Card art:** first a 3-sheet test at about $0.50, then the full set at about $8–15 (2×2 sheets per idea, cut into tiles).
4. **UI calls:**
   - **Gold for the words of God and Jesus** (your idea): it widens the rule that gold is only for the logo flower and illuminated initials. Approve, or `--speech` goes back to ink and the bold weight stays. On High-contrast Parchment it falls back to ink (a darker gold, #5c4515, passes but reads brown).
   - Check the 22 marked spans of God's speech and the 32 bold key phrases (`docs/DECISIONS.md`, "Words of God and Jesus; emphasis"). Left unmarked: the angel of the LORD (Gen 22), the man at the Jabbok (Gen 32), and the Levitical laws quoted in Ruth.
   - At 390px, a celebration toast covers the Continue pill until it is dismissed.
   - Every card shows the same tagged portrait until the card art exists.
   - The idea-card fade style.
   - Check the four "Earliest copies" claims (Genesis, Ruth, Mark, Romans), sourced from Wikipedia. The shelf is monochrome for now; the "greyscale to colour as completed" fill from GOAL_PROMPT waits for your call on colour.
   - The idea-card header still uses the older `text-fg-muted` and `bg-surface` classes.
5. **Your uncommitted art** (unchanged from M1): `docs/ILLUSTRATION_GUIDE.md`, `docs/art/reference/*-v1.png` and `docs/art/scenes/`. Commit them when ready.
6. **Push permission** for the M2 commits.
7. **Later (M7):** the Vercel project and DNS for myrtle.tinyforestlabs.com, and the LICENSE files.

## Deferred

- **Accounts and cloud sync:** recommended Supabase, optional sign-in, local-first. Rob deferred it (2026-12-05).
- **"See it" map moments** in Path sessions: done in M3 (a small engraved Natural Earth map of the place, linking into the Atlas).
- **Era-end reviews on the Path:** not wired. Reviews come from journey milestones (station, every 10 cards, a book's cards).
- **Familiarity:** it only opens "Go deeper" for newcomers so far.
- **Ruth and Romans:** their ideas aren't on the Whole Story path yet (validator warnings). That waits for M4's path build-out.

## M3 (started 2026-12-05; Rob accepted M2 as is, tweaks later)

1. **Sprig in the medallions:** done. The sprig stands left of the letter in every medallion; small portraits use a face crop.
2. **Glossary:** done, at /glossary (linked from Read and the footer).
3. **Mentions in the text:** done. Tagged people, places, objects and concepts get a dashed underline and a card (portrait, links to the glossary); measures, money, time and roles were already marked by Then & Now. Unusual words are a new Then & Now kind, "word" (21 drafted: altar, baptism, Sabbath, Son of Man and so on; need Rob's content review). Dates ("AD 70", "550–330 BC") are marked in prose and in the claims of "Before you read" and Evidence, with a card saying how long ago that was and what BC and AD mean.

3b. **Pronunciation and original names:** done (respelling, a speaker button using the browser's voice, Hebrew/Greek with transliteration and meaning) for all 38 people and 23 places. Drafted by Claude: needs Rob's content review. Real recorded audio would need spend approval.

**Where I stopped (2026-12-06, later):** the Bible reader plan (docs/plans/bible-reader.md) is approved and step 1 is done: the complete index of names. `npm run import:names` builds `data/names/` (every person, group and place in the Bible from STEPBible's TIPNR, 4,250 entries with every verse they appear in; 910 places with OpenBible.info coordinates and certainty) and `data/xrefs/` (the strongest cross-references). Our 23 hand-written places and 38 people are linked to it in `data/names/links.json`, and nothing we wrote was changed. Later the same day (Rob's five asks): the reader is now in focus mode with a slide-out "In this chapter" panel (cast, places, and links into Read, the Path, the Atlas, deep dives and the glossary); "How we built this" is in the footer (draft: please check the models and effort, especially that Opus ran at high effort); the Christmas story and holidays-and-calendar paths are outlined in docs/plans/paths.md. Next: multi-path support, then draft the Christmas story path (Matthew 1 to 2, Luke 1 to 2) for review in time for December.

The reader panel now has pictures: the chapter's painted scene (10 chapters have one so far) or a feathered slot waiting for one, portrait medallions beside each person, and a small chart of the chapter's first located place. Which chapters get paintings next is a spend question for Rob.

Several paths can now exist side by side: /paths lists them, each has its own board, progress and award (rule path-complete), and session URLs stay /path/<session>. Next: the Christmas story path as a draft.

The Christmas Story is drafted as the second path, in time for December: thirteen sessions from Isaiah 9 and 7 through Luke 1 to 2, Matthew 1 to 2 and John 1, each with a key idea and a four-question quiz, six new people (Mary, Joseph, Zechariah, Elizabeth, Herod the Great, Isaiah), four new books started (Isaiah, Luke, Matthew, John), 35 sources, and a path-complete award. It shows on /paths beside the Whole Story, with the nativity painting. All draft, waiting for review.

My Journey now lists the paths, under the road: a card for each (its painting, length, award and your progress), so the Christmas Story is one click from your journey rather than hidden behind the main path's board.

Chapters in the reader can now show a real painting, statue or manuscript when Myrtle has no painting of its own, always cited under the picture. Ten are in as drafts for review, among them Rembrandt's Sacrifice of Isaac for Genesis 22, Tanner's Annunciation for Luke 1, Giotto's Magi for Matthew 2, the Great Isaiah Scroll at Isaiah 53 and Papyrus 66 for John 1.

The reader panel has a new aside, In films, books and songs: where a chapter turns up in modern media, each one sourced. Nine drafts to start: Legend of the Seeker beside Matthew 2, Linus in A Charlie Brown Christmas at Luke 2, East of Eden at Genesis 4, Superman and Moses at Exodus 2, The Prince of Egypt across Exodus, Ben-Hur and the wise men, Aronofsky's Noah, Handel's Messiah at Isaiah 9 and 53, and Leonard Cohen's Story of Isaac at Genesis 22.

There is now a log of the art we still need, docs/plans/art-needed.md: every person without a medallion and every stop or slot that wants a scene, with notes for the prompt, kept up as content is written. Mary's approved portrait now shows on her page; it had not been linked.

Every medallion now has something in it: ten stand-in paintings, unfinished on purpose and faceless, for a man, a woman, a boy, a girl, an artifact, a concept, and places in four settings. People and places each name theirs; they show until a real portrait is painted, and are drafts for Rob to review.

The initial-letter medallions are gone: glossary terms, the chapter cast and journey stations now show the stand-in paintings too, with five new artifacts (coins, measures, a scroll, an altar, a harvest) so terms are not all the same picture.

The stand-in people now dress for their era: patterned wool for the patriarchs, tunic and tasselled mantle for the first century, and an Egyptian, a Babylonian and a Roman for the foreigners, so Pharaoh, Nebuchadnezzar and Pilate no longer look like villagers of Bethlehem.

The reader now breaks every chapter into sections with the BSB's own headings as small eyebrows ("The Shepherds and the Angels", "The Prophecy of Simeon"), in both translations, so a long chapter reads as a few short scenes.

The Jesus in the Old Testament outline is trimmed to 16 stops for Rob's review: three pairs merged where they tell one story, and the two weakest links dropped. No session is written until he approves it.

Jesus in the Old Testament is written: sixteen draft sessions from the first promise in Eden to the road to Emmaus, each labelled promise, picture or prophecy, with fourteen new key ideas and quizzes, nine new Old Testament book pages, and the "Hearts burning" award. It waits for Rob's read-through.

Portraits now stay centred at every size. Each painting's focus point was remeasured by hand (the nose for people, the middle of the scene for objects and places), and a per-image scale lets the faceless stand-ins and the object and place paintings show their whole subject in the small bust and face crops instead of a blank oval or a corner of a table. Noah, Mary and Paul's medallions lean toward their faces. Everything was recropped from the existing sources; nothing new was generated.

The two themed paths now have pictures. Sixteen stops on Jesus in the Old Testament and Christmas show a public-domain painting at the top of the session and in their medallion on the map: Rembrandt, Caravaggio, Giotto, Tissot, Rubens, Lastman, Flinck and Holman Hunt. Each is cited under it with its museum label and a link to Wikimedia Commons. Eight of them are new chapter pictures in the reader too. All are drafts for Rob to look over, and a Myrtle painting can still replace any of them.

The Atlas is now the whole screen. The map fills the window, with a small pill for leaving, the list of places and journeys, and the theme. Pointing at a pin shows a card with its picture, what happened there and how many ideas mention it; choosing it slides its full story in from the right. The eras run along the bottom, and an era with a story of its own opens its moments from The Whole Story above them (Patriarchs has six, with Abram's and Jacob's journeys beside them): point at one to light its places, choose it to fly there and read its recap, with a link into the path. On phones the details come up as a sheet over the bottom half.

The Atlas map is easier to read: the sea is a shade apart from the land and ruled with fine hatching, coasts carry engraved lining, hill shading shows the lie of the land, and seas and rivers are named in italic. The era stops along the bottom are now medallions (Abraham, Moses, Ruth, David, Jesus, Paul and scene roundels), in colour when chosen.

In Ink the Atlas now lifts the land to a dark grey and sinks the sea below it, with quieter ruling, so the hills show and the coasts read at a glance.

Book awards: every book of the Bible now has a medal. At the foot of each chapter in the Bible reader there is a "Mark chapter read" toggle (it can be undone) with a running count. When the last chapter is read, a card lists what remains: key ideas and quizzes for the 17 books Myrtle has written, then a closing reflection. Finishing them earns the award, with the usual celebration. The 62 new awards are drafts awaiting approval. On the Journey page, awards for books not yet begun sit in a compact grid of book names that link to the reader.

Bookmarks for reading the Bible: every book has a ribbon on My Journey that fills as its chapters are marked read in the reader and turns solid once a closing reflection is written. Long books have arc bookmarks (Genesis 1–11, 12–25, 26–36, 37–50; Psalms by its five books; 77 arcs in all), each asking its own reflection at the end of the arc. The chapter footer shows progress through the current arc, the arc card when it is read, and the book card when the whole book is. The celebration shows a ribbon for a new bookmark. The key-idea book awards are back to ideas only, and award cards use the cream card surface.

Rewards now carry colour. Bookmarks can be painted: a slice of a painting that fills in from the top as chapters are read, with 18 using existing scenes until per-book ribbons are generated. Each key-idea Book award shows a small fan of that book's own card paintings that colour in as its ideas are read.

Awards on My Journey now sit on a trophy shelf: a sideways-scrolling row for each kind (paths, people, key-idea decks, habits), and the Bible bookmarks in a row for each section of the Bible, from the Law to Revelation.

Each book of the Bible now has one award that grows: a deck of its key-idea cards, shown from the back, which comes into colour as its ideas are read. Reading the whole book tucks its bookmark into the deck.

The reader panel now has cross-references, "Elsewhere in the Bible": for each chapter, the passages readers most often link its verses to (from OpenBible.info), grouped by verse, each with the opening words of the verse it leads to and a link straight there.

The reader panel also lists the chapter's words and measures: the cubits, hours, coins, roles and customs it mentions, each with what it means today and the verses it is in, linking to its Then & Now page.

Path checkpoints: in a session each key idea now reads as six cards and then its own quiz. Getting every question right earns that idea's card on the spot and opens Go further; a miss explains the answer and offers the idea again, the quiz again, or the whole Bible chapter. Earlier sessions' due questions moved to a short Review step near the end.

The road on the Path front door now begins at the first stop and ends at the last, with no road running on past either end.

The chart behind the Path is now a panorama: it slides a step along with each stop, from the Aegean at the start to Mesopotamia at the end.

The ring round the current station on My Journey is a true circle again (it had been stretched into an oval).

On My Journey, cards not yet collected are plainer (no ruled lines), and "Open the idea" opens it in focus reading. The ring round the current station on the road is no longer cut off.

On the Path, moving between stops now feels like travel: the view pulls back, pans along the road and closes in again, and the stop you reach grows into the big medallion when you arrive.

Read now opens each book onto a choice: the key ideas or the Bible text. The lighter spines (books without key ideas yet) open the Bible text directly, so every book of the Bible is one click from the shelf. Book pages list their chapters, and the opened-book spreads fill the window.

The little dotted chips in the prose (names, dates, Then & Now) now preview on hover and open the context sheet on click.

The dive-in spread now shows how far you have got. Each key idea is a small card in the book's deck, collected, read or still to come, with a count of cards collected. The chapter grid on the facing page fills in chapters read, outlines chapters opened and offers to pick up where you left off; the same grid on the book page shows it too.

Every chapter of Ruth now ends with a short check: three questions on what you have just read, which pass the chapter when all are right (a tick on its square in the chapter grid). Once every chapter question is answered, the Ruth test opens: a fresh set from across the book each time, one question at a time, with the chapters worth another look when it goes badly. The bookmark goes bronze, silver or gold by the chapter questions and the best test. Genesis is next, then the rest of the Bible through the hydrate-book run.

Reading a key idea now works like Deepstash: one card that stays put, with the opening page, about five short pages each with a picture, then three questions. A miss points back to the page that has the answer and lets the reader try again; right answers grow a myrtle sprig that flowers when the card is collected. Ruth has 35 openly licensed pictures across its ten ideas, with placeholders where none fit yet.

The opening page of each idea card now puts its picture under the title, large and whole, since there is no paragraph for it to sit beside; the Blake painting of Naomi, Ruth and Orpah lost its white scan corners.

On a computer, each idea card now sits over its page's picture, faint across the whole screen, changing softly as you turn the pages, and the left and right arrow keys turn them.

The progress bar on an idea card now fills from left to right as you move on, starting as soon as a new idea opens. The opening page is a centred title page again, with the painting as large as the card allows.

The painting on an idea's opening page is now as large as the card allows: in a wide, short window the title sits beside it, and in a taller one above it.

The sprig beside each question now looks finished: it sits in a round medallion with its whole outline of pale leaves, and a pair turns ink with each right answer. The finish page shows the same fuller sprig with its gilt flower.

Path sessions now look like the idea cards: a framed card over a faint picture of the step, with a bar that fills as you go, Back and Continue at the foot and the arrow keys to move. Both now have the Aa reading settings in the corner, from one shared frame.

The chapter panel on a wide screen now runs from the top of the window, so its heading lines up with the reader's top bar.

In a Path session the Read step no longer shows a card inside the card with its own counter and dots: the idea's pages sit straight in the session card, turned by its Next card button.

The top bar of a Path session now shows the cards or questions inside the step you are on: its segment widens and splits into a short bar per card, with a dot under each, filling as you go. Turning a card fades the new one up, like moving between steps, rather than sliding it in.

The step you are on now stands out in the top bar of sessions and idea cards: it is darker and a little thicker, the steps done are a softer shade, and the steps still to come stay pale.

In a Path session the top bar now marks the steps with questions (each Check, and Review) with a small diamond at the end of their segment, so a reader can see a quiz coming. It fills in once the step is passed.

Questions in a Path session can no longer be skipped, and any question in a session or on an idea card can be answered from the keyboard with 1 to 4 (or A to D). The quiz diamond in the top bar grows with the current step.

In a session, the questions lost their own row of dots and their inner frame: they sit flat on the session card like the idea cards, and the top bar shows where you are.

The Whole Story now has a painting for every idea: 30 public-domain works from Wikimedia Commons (Michelangelo, Cole, Bruegel, Rembrandt, Velázquez, Tissot, Leonardo and others), plus the Rembrandt and Blake chapter pictures for the binding of Isaac and Jacob's ladder. Each shows on its idea's opening page and behind the card in a session, so the backdrop changes as the reader moves through: era, idea, idea, place, back to the opening to reflect, and a look ahead on Next. All draft, credited, with a source link.

In a session the card body is now just the step: the line that said where it sits ("Read · idea 1 of 2 · Genesis") is a breadcrumb at the top after the session's name, and the link to the full idea sits quietly in the middle of the footer.

A session now opens on its picture, with the title and a single line (session number, era, minutes) below it and the recap straight after, so the reading shows without scrolling.

A session's first page now reads like a story book: picture, centred title, then the story, with "Session 1 of 16 · Creation · 15 min" quietly in the footer.

In a session, every summary card now ends with a verse chosen for that paragraph, under a rule with a small open book in it, so there are no verse-only cards left; and each step sits centred in the card.

Session cards now have their own headings, every verse cut-out has the open-book rule, and each verse has a "Go to {Book}" link that opens the reader on that verse in its chapter.

Session progress is now kept apart from the books: what is read and answered inside a session counts for the Path only, and the book pages count only their own reading and quizzes.

A Path is now walked in steps: every "Session" readers see says "Step", and the parts inside a step are called parts.

Every kind of quote now has its own icon: the open book is kept for the Bible alone, with a quill for writers, a pillared building for creeds and councils, a note for hymns and a scroll for records.

Beyond can now hold content. Each era has a folder of key ideas and quizzes, checked like the books (quotes from outside the Bible must come from a public-domain source and show their kind's icon). A Path step can mix them with book ideas, which the "How We Got the Bible" path needs.

The "How We Got the Bible" path has its first six steps in draft, from words told in families to the Law, the Prophets and the Writings. They quote Scripture and two public-domain works (the Sirach prologue in the King James Version and Josephus in Whiston's translation), each with a quiz, and wait for Rob's review.

Quotes from people now show who said them: a person icon, or their medallion when they have a real portrait (Josephus is the first, with an icon until his portrait is made). The six era I steps of How We Got the Bible have pictures behind them, all public domain or openly licensed and credited: Rembrandt's Moses, Luyken's etching of Jehoiakim burning the scroll, a scribe's palette, Schnorr von Carolsfeld's Josiah, Doré's Ezra, and the Great Isaiah Scroll. docs/plans/beyond.md lists the people, places, artifacts, concepts and scenes that could become medallions, deep dives and paintings, era by era.

Myrtle will launch with its drafts showing. The "draft" tags are gone; instead the homepage says plainly, in a note linking to How we built this, that Myrtle is an experiment in making a Bible guide with AI, that every claim names its sources, that no Bible scholar has reviewed it yet, and asks readers to tell us what is wrong. How we built this says the same.

Readers without a GitHub account can now email corrections to myrtle-feedback@tinyforestlabs.com from the report page; the email opens with the same prompts as the content form.

How We Got the Bible now runs to step 11: era II, Greek and the New Testament, adds five steps from the Septuagint to the earliest New Testament papyri, each with its quiz, sources and a public-domain picture from Wikimedia Commons. Eras III to VI (steps 12 to 28) are next.

Myrtle launches without accounts. The first time a reader collects a card or finishes a Path step, a quiet note explains that their progress is saved in this browser and offers a copy to download.

Beyond ideas now count on My Journey: How We Got the Bible earns cards, shown on the shelf under their era, and its steps can be finished.

My Journey in the header now shows where you are: your station medallion, traveler title and XP, on every page. On phones it is the medallion alone.

The top nav now reads Read, Atlas, Paths, Beyond. Threads became Paths, and the old Threads address leads there. The header name is a plain capital letterhead, and on phones the mark stands alone.

On My Journey, its header pill now shows it is selected with a dark edge.

The My Journey badge now reads "Level N" under the traveler title, and a gold ring around the medallion fills as XP builds toward the next level, at every width and in both themes.

The My Journey badge now appears on every page, focus mode included: the Atlas, the Paths board, Path steps, key ideas and the Bible reader show the same ringed portrait and level as the site header.

The My Journey badge is now a menu: your level, links back to what you were reading, theme, BSB or KJV and reading settings, in one place on every page. BSB or KJV is one choice for the whole site, and each whole-verse quote can be flipped on its own.

Step 2 is done too: the chapter reader at /bible (every chapter, BSB with a KJV switch, every person and place underlined with its card, the first time each section names it). Next: step 3, the X-ray (cast, places chart, words, cross-references, go deeper), then highlights and notes, and reading plans. Marking a chapter read (progress, XP, streaks) comes with reading plans.

**Earlier (2026-12-06):** Rob's Path front door is built (draft for review): `/path` is a full-screen, game-like winding road over the antique chart (level, title, XP and avatar top right; gentle parallax and floating cards), stop by stop, with each stop's cloud, cards, 80% unlocking and gold mastery. Every map but the Atlas is now the same Natural Earth chart (the session "See it" map and the deep dive map included). Next: a focus mode for Read and the Path sessions, once Rob sends his Deepstash examples. Paths plan in docs/plans/paths.md: the Jesus in the Old Testament outline (21 stops) waits on Rob's review. Also proposed and waiting on Rob's go: import TIPNR and OpenBible.info (every person and place in the Bible, with verses and coordinates) as a complete index, with events as a new entry kind (post-Bible events are the spread-of-the-church timeline in M5), then M4's books in batches. Before that, M3 item 5, deep dives, is built: the engine (schema, validator, progress rule, award kind, pages at /deep-dives and /deep-dives/[id], links from mention cards, the glossary and the footer) and one pilot, Abraham (9 sections across all four lenses, a timeline from Haran to today, three traditions side by side, the starry-night scene as hero and four picture slots awaiting art, 20 questions, the award "Friend of God"), drafted for Rob's review. Next candidates to propose: Jerusalem, the Ark of the Covenant, covenant. Also still awaiting review: word entries, the four journeys, places, eras and pronunciations.

4. **The Atlas** (done: map, pins, panel, era timeline, See it, journeys with step-through; content awaiting review): map and time, place pins, routes, and the "See it" moments the Path sessions already point at. A paid map service or key needs Rob first.

5. **Deep dives** (done: engine and the Abraham pilot, drafted; needs Rob's content review): one long page per main person, place, object or concept, section by section through four lenses (in the Bible, in history, on the map, its impact), each section ending in a short check. Answering every question right (misses can be answered again) earns the dive's own award and 25 XP. Content is content/deep-dives/<id>.json with an award of kind "deep-dive". Every dive has a hero picture and a timeline of its subject up to today (or to where it is lost to history); a concept's dive also shows how at least three traditions read it. Section pictures are slots: hatched placeholders with a brief until art is generated (needs spend approval) and added to content/art/scenes.json.
