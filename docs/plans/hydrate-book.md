# Hydrate a book

The procedure that takes one book of the Bible from a stub to a full MVP
book (docs/plans/mvp.md). Genesis and Ruth are the models: copy their shape.
One book is one commit.

## 1. Read it

Read every chapter from data/bible/bsb/<Osis>/<ch>.json (`npm run verse --
"Exod 3:14"` for a single verse). Note the turns of the story, the lines
people remember, and the people, places and objects that matter.

## 2. The book card (content/books/<id>/book.json)

- `bigIdea`: one sentence.
- `context`: author, setting, date and manuscripts, each a claim with its
  certainty. Authorship is usually `debated` with a tradition position and a
  modern-scholarship position. Manuscripts name the oldest copies (Dead Sea
  Scrolls, the great codices) with sources.
- `arcs`: 2 to 6, each with a range, a two-sentence summary and an `era`
  (src/lib/story.ts) when the book tells a story.
- `tags`: the main people, places and themes; every id must exist.

## 3. The deck (ideas/ and quizzes/)

Short books get 3 to 6 ideas, long ones 12 to 17. Each idea:

- A title, 2 to 4 body paragraphs of 90 words or fewer, with `heads` for
  paragraphs after the first and one `verses` ref per paragraph.
- 1 to 3 quotes, copied verbatim from the BSB data (never typed from memory),
  with `speech` spans for God's words.
- `deeper`: what traditions make of it, Jewish and Christian readings, the
  New Testament's use of it, and history or archaeology where it helps.
- `claims`: scripture claims cite refs; anything else cites sources; debated
  claims give 2 or more positions, each attributed.
- A card: a 60 to 200 character summary and the index of a quote of 225
  characters or fewer.
- A quiz of 3 or 4 questions on what the idea teaches, with plausible wrong
  answers and an explanation that points to the verse.

Style (docs/STYLE_GUIDE.md): 8th to 10th grade, dates hedged with "about",
interpretation attributed to whoever holds it, no "scholars agree", no
"proves", no em dashes, "Not quite" never "Wrong".

## 4. Chapter quizzes (chapters/)

Every chapter gets `<id>-chapter-<n>.json`: 3 questions on what happens in
that chapter, each with a ref to the verse that answers it. Wrong answers
should be plausible to someone who has not read the chapter. Check every
answer against its verse by printing the two side by side before commit.

## 5. The glossary

Add every person, place and object the deck tags that is not yet an entity
(content/entities), with a summary, pronunciation, original name and a
sourced claim. Places with a known location also go on the map.

## 5b. World events (content/world-events.json)

Rob, 2026-12-07: "the goal as always is to help ground the biblical story and
its date in the real history of the world". For the book's era (ERA_YEARS in
src/lib/story.ts), add **5 to 10 new events** from elsewhere in the world
(Rob, 2026-12-07: "5-10 new ones per book"), chosen where the file is thin:
one sourced sentence each (fetched, not from memory), a hedged year, a pin
(`location`, "approximate" for a region), and a 2 to 4 sentence `detail` for
the Worlds. Never an event the Bible itself narrates, and never one already
in the file. Spread them across regions, not just Greece and Rome. Each one
also gets its picture (`image`): a photo of the site or object, or an old
painting, from Commons, openly licensed, cropped square at 320px to
public/art/world/<id>.webp, as its Atlas card shows it in a rounded square.
Tag the powers it names in `realms`, spelled as Cliopatria has them
("Hittites", "Kushan Empire"), then run `npm run art:borders -- <geojson>`
so their outlines show while it is hovered; the script warns about a power
with no outline near the event's years. Each power it names needs a card in
content/powers.json (when it lasted, its best-known ruler, places, events,
how it ended, a short story, every line sourced); `npm run validate` warns
about a power with none.

## 5d. Dialogue (content/speech/<id>/)

Every quotation in the book is tagged with who says it, so the reader can
set dialogue as the reader chooses (bold by default), name the speaker on
hover, and put the words of God and of Jesus in gold. Jesus's words also come
from the BSB's own markup; God's come only from these tags.

1. `npm run speech:extract -- <id>` finds every quote in the BSB text (with
   quotes within quotes and speeches that run over a paragraph break) and
   names the speaker where the wording is plain ("the LORD said,"). Expect
   about 40%. Re-running keeps every quote already read through.
2. Read the rest through, chapter by chapter, with the text beside it (an
   agent per 10 to 25 chapters works well, two at a time). For each quote:
   - `who`: the speaker's id from data/names/entities.json. `lord` is God
     (the LORD, God, the word of the LORD), and turns the words gold;
     `jesus` is Jesus.
   - `label` instead, where no single entry fits ("the builders", "the
     men of the city"), or with `who` for a better name in the moment.
   - The angel of the LORD gets `label: "the angel of the LORD"` and no
     `who`: not gold, since readings differ on who speaks. Add a `note`.
   - A quote within a quote (`within`) is spoken by whoever is quoted:
     Abraham telling what God said is God's words.
   - Fix wrong guesses, never the spans; a span that is wrong gets a `note`
     and stays unchecked. Set `checked: true` when the quote is confirmed.
3. `npm run validate` checks each span still sits on its marks and every
   speaker exists, and counts quotes not yet read through.

## 5e. Read-along cues and scenes (content/books/<id>/cues/)

While the chapter is read aloud, the side panel follows the story scene by
scene (Rob, 2026-12-07). Whoever is speaking comes from the dialogue tags
(5d) and God's row from the text; the rest is written here, one file per
chapter (the shape is in src/lib/cues.ts; Genesis is the model).

**Scenes** (`scenes`): the chapter cut where the story turns, which is
often not where the BSB's headings fall. In order, without gaps, covering
every verse. Each has:

- `title`: a few words ("Abram crosses Canaan").
- `place`: where it happens, an id from data/names/entities.json, when the
  verses don't name it.
- `cast`: who is there though the verses don't name them.
- `notes` ("Worth knowing"): 0 to 3 short notes that make the scene come
  alive, each from its verse on: a fact from the world it happened in, a
  distance, a custom, a word's meaning, something the text does that a
  reader would miss. Plain words, interpretation attributed, dates hedged.
  **Every note must add something new** (Rob, 2026-12-07): never what a
  cue beside it already says, and never what an earlier chapter's note
  said. The validator warns when a note repeats its chapter's cue text;
  repeats across chapters need a read-through.

**Cues** (`cues`): one per scene, not per verse: a run of verses and the one
thing a reader would want beside them. The first cue that covers a verse
wins. `to` is one of:

- `god`;
- `name:<id>` (someone or somewhere the chapter names);
- `event:<id>` (the book's map.json);
- `idea:<id>` (one of the book's key ideas that reads this chapter);
- `word:<id>` (a Then & Now entry the chapter's text uses; see 5g);
- `thing`, with its own `title` and a two-sentence `text`, for an artifact
  or idea the panel has no entry for (the ark, the expanse).

A `name`, `idea` or `word` cue must be something the panel shows for this
chapter, or the panel falls back to the verse's first row. `npm run
validate` checks the verses, that scenes run in order and cover the
chapter, that each cue points somewhere, and the notes' prose.

## 5f. Audio timing (data/audio/)

The read-along needs every chapter's words timed to the recording.

- **BSB** (Bob Souer, public domain): run
  `scripts/audio/align.py <Osis>` in the aligner's Python environment (it
  downloads the chapters it lacks; downloads need Rob's OK per book). Read
  the log: a chapter flagged CHECK has words stretched over 2.5 seconds or
  bunched under 40 ms; listen to it before committing. Commit
  data/audio/bsb/<Osis>/.
- **KJV** (LibriVox, public domain): `scripts/audio/align_librivox.py`, the
  same way, once the player plays KJV.

## 5g. Then & Now (content/reference/)

Old words and customs the book's text uses that a reader today would trip
on (a cubit, a birthright, gleaning, a threshing floor): an entry each
where none exists, with the then, the now and a source, so cues and the
reader can point at it.

## 5h. Map and journeys

Besides places with a known location (step 5): the book's own story events
in content/books/<id>/map.json (BookMap in src/lib/content/schema.ts; no
book has one yet), each pinned and tied to its verses, and any
journey the book tells (content/journeys/), drawn stop by stop.

## 5i. Through the ages (content/books/<id>/reception.json)

Rob, 2026-12-07: "how that book was viewed through the ages, commentaries,
prominent scholars". How the book has been read, from its first readers to
now. An agent per book, two at a time, reading fetched sources (never from
memory).

- 6 to 12 entries, in time order, across these at least where they apply:
  inside the Bible itself (later books and the New Testament reading it);
  Second Temple readers (the Dead Sea Scrolls, Philo, Josephus); the rabbis
  (Talmud and midrash); the church fathers (Origen, Augustine, Chrysostom);
  medieval Jewish and Christian commentators (Rashi, Ibn Ezra, Maimonides,
  Aquinas); the Reformation (Luther, Calvin) and the Catholic and Orthodox
  responses; modern critical scholarship (who proposed what, and that it is
  debated); and the book in art, music and public life where it mattered
  (Negro spirituals and Exodus, Handel's Messiah and Isaiah).
- Each entry: `era` and a hedged date, `who` (a person, a group, or a work),
  `tradition` (Jewish, Catholic, Orthodox, Protestant, critical, other),
  what they made of the book in 2 to 3 plain sentences, attributed, a short
  verbatim quote where a public-domain one exists, and `sources`.
- Fair to every tradition: say what each reader held, never which one is
  right. No "scholars agree", no "proves".
- Every person named who could carry the story (Rashi, Augustine, Luther)
  goes on the Beyond list (5j) as a medallion or deep-dive candidate.

The book page section that shows it ("Through the ages", on the opened
book) and its schema are built with the first book done.

## 5j. Gathering for Worlds, Beyond, paths and echoes (docs/gathered/<id>.md)

Reading a book closely turns up material for things that are organized by
topic and era, not by book. Log it here as it comes, with verse refs and
sources, so those are built from what was gathered instead of from a blank
page. One file per book, so two agents never write the same file.

- **Worlds** (docs/plans/worlds.md): daily life the book shows (clothing,
  food, work, buildings, music, games, money, law, family), each with its
  verses, filed under its World and room.
- **Beyond** (docs/plans/beyond.md): people, places, objects and topics
  the book raises that reach outside it (manuscripts, archaeology, Second
  Temple background, how it was read; see 5i), with era, priority (A, B, C)
  and any Commons picture. Roll new rows into beyond.md's tables.
- **Paths** (docs/plans/paths.md and the MVP's list): stops for planned
  paths (the parables, Paul's journeys, the line of David, a person's or
  place's path), each with its verses and the key idea that covers it.
- **Echoes**: where the New Testament quotes or alludes to this book (or,
  for an NT book, which Old Testament passage it uses). Logged only; the
  echoes themselves wait on Rob's go.

## 6. Art

Pictures are part of done. No AI image is made without Rob's go; everything
else happens with the book.

- **The cover painting** (content/art/books.json, the book's `hero` slot;
  Rob, 2026-12-07: "lets make sure the hydrate work per book also pulls a
  cover painting to use as the background"). Every book gets one: a
  public-domain painting (or a manuscript page or relief, where no painting
  fits) of the book's best-known scene, wide enough to crop to the hero
  band. Save it as webp at about 1800 px wide in public/art/books/<book>/hero.webp
  and give `brief`, `alt`, `title` as a museum label, `credit`, `sourceUrl`,
  `focus` and `status: "draft"`. Not one already used for an idea, chapter
  or fact. The validator warns about a book with none. The other slots
  (author, audience, setting, date, manuscripts) are filled the same way
  where a good picture exists.
- **Ideas** (content/art/ideas.json, keyed `<book>/<idea>`): one slot for the
  opening page and one per body paragraph, each with a `brief`. Fill the
  slots that have a strong public-domain or openly licensed picture on
  Wikimedia Commons (a painting, engraving, manuscript, artifact or photo of
  the place): check its licence on the file page, save it as webp in
  public/art/ideas/<book>/, and give `alt`, `title` as a museum label,
  `credit`, `sourceUrl`, `focus` and `status: "draft"`. Leave the rest as a
  brief.
- **Chapters** (content/art/chapters.json): the book's best-known moments
  get a chapter picture for the reader's side panel; an idea picture can be
  reused.
- **Did you know** (content/did-you-know/<id>.json): 2 or 3 surprising,
  sourced facts per book for the home card. Each needs a picture (`image`,
  saved in public/art/facts/ or reused from the book's ideas) and `from`, the
  Myrtle page it was drawn from (usually the key idea, as
  `/read/<book>/<idea>`), which the card links to. Its `tags.passages` tie it
  to the book, so a reader in that book sees it first.
- **The log** (docs/plans/art-needed.md): every new person who has no
  portrait gets a medallion row, and every key moment with no good Commons
  picture gets a scene row, each with "Where" and notes for the prompt
  (dress, setting, what the text says they look like). Mark rows with a
  known Commons candidate **Commons**.
- **Placeholders**: every new entity names its stand-in medallion
  (`placeholder`) by kind, sex, era and setting.
- **What a picture may show** (Rob, 2026-12-08):
  - Historical, openly licensed art may show God. AI art shows God only
    as a hand, never a face or a figure.
  - Nudity is allowed in historical art, but tag it: visible genitals or
    buttocks (nude infants and putti too) or a woman's bare breasts; a
    bare male chest doesn't count. Set `nudity: true` and give a `swap`,
    the picture shown when the reader turns on "Hide artworks with
    nudity". Usually the swap is the same work cropped so the nudity is
    out of frame, made with sharp and saved beside it as
    `<name>-swap.webp`. Give it its own `alt`, a `title` ending
    "(detail)", the original's `credit` plus ", cropped", the same
    `sourceUrl`, a `focus` and `status`. A swap never has nudity itself.
    The validator checks all of this, the swap's file and its licence.
  - Still avoid gore: no bodies, wounds or executions in detail.

## 7. Sources

Every source in content/sources is a page that was fetched and read before
it was cited. Wikipedia, the Jewish Encyclopedia, Sefaria and church
documents are the usual ones.

## 8. Check and commit

Run prettier on the new files, then `npm run check` must exit 0. Log the
book in docs/DECISIONS.md and update the status table in mvp.md. The quiz
checker (`validate:quizzes`) costs money and runs only with Rob's go.
