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

## 5e. Read-along cues (content/books/<id>/cues/)

While the chapter is read aloud, the side panel turns to what the story is
on (Rob, 2026-12-07). Whoever is speaking comes from the dialogue tags (5d)
and God's row from the text; the rest is written here, one file per
chapter: `{ "cues": [{ "at": "1-5", "to": "..." }] }`.

- `to` is one of: `god`; `name:<id>` (someone or somewhere the chapter
  names, from data/names/entities.json); `event:<id>` (the book's map.json);
  `idea:<id>` (one of the book's key ideas that reads this chapter);
  `word:<id>` (a Then & Now entry the chapter's text uses); or `thing`, with
  its own `title` and a two-sentence `text`, for an artifact or idea the
  panel has no entry for (the ark, the expanse, "in God's image").
- One cue per scene, not per verse: a run of verses and the one thing a
  reader would want beside them. Cover the chapter; the first cue that
  covers a verse wins.
- Reader copy rules apply to a thing's note: plain words, interpretation
  attributed ("many scholars"), dates hedged.
- A `name`, `idea` or `word` cue must be something the panel shows for this
  chapter, or the panel falls back to the verse's first row.
- `npm run validate` checks the verses and that each cue points somewhere.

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

## 7. Sources

Every source in content/sources is a page that was fetched and read before
it was cited. Wikipedia, the Jewish Encyclopedia, Sefaria and church
documents are the usual ones.

## 8. Check and commit

Run prettier on the new files, then `npm run check` must exit 0. Log the
book in docs/DECISIONS.md and update the status table in mvp.md. The quiz
checker (`validate:quizzes`) costs money and runs only with Rob's go.
