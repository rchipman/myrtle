# Content drafting brief

For anyone, person or model, drafting a batch of Myrtle content. Read
`docs/STYLE_GUIDE.md` first; it wins wherever this brief is silent. The schema
is `src/lib/content/schema.ts`. Copy the shape of the Ruth files under
`content/books/ruth/`.

## What a book batch contains

| File | What | How many |
| --- | --- | --- |
| `content/books/<book>/book.json` | `Book`: big idea, context card (author, audience, setting, date — each a claim), genre, `storyPlace` (an era id from `src/lib/story.ts`), reading minutes, arcs | 1 |
| `content/books/<book>/ideas/<id>.json` | `KeyIdea`: 1–5 paragraph "2-minute version" in `body`, optional `deeper` paragraphs, 1–3 verbatim quotes, `whereToRead`, claims, tags | 3–7 per arc |
| `content/books/<book>/quizzes/<idea-id>-quiz.json` | `Quiz` with `idea` set: 3–5 multiple-choice questions, each with an explanation and the `ref` that supports the answer | one per idea |
| `content/books/<book>/quizzes/<book>-review.json` | `Quiz` without `idea`: the book review quiz | 6–10 questions |
| `content/did-you-know/<id>.json` | `DidYouKnow`: one curious, sourced fact | 1–2 per book |
| `content/people/`, `places/`, `objects/`, `themes/` | entities the ideas tag | as needed |
| `content/sources/<batch>.json` | the batch's new sources (array of `Source`) | one file |

Every file you write has `"status": "draft"`. Never set `approved`.

## Depth layers

Each key idea is read at three depths, so write all three:

1. **`body`** — the 2-minute version. What happens, and why it matters. No jargon
   without a definition.
2. **`deeper`** — 1–3 paragraphs: context, related passages, how the idea connects
   to the rest of the Bible, and where traditions read it differently.
3. **`claims`** — the evidence layer: every factual statement that is not obvious
   from the quotes, each with a certainty level and sources. Debated questions
   (dates, authorship, historicity, archaeology) go here with ≥ 2 positions.

## Quotes and references

- Get every quote from the local text: `npm run verse -- "Gen 12:1-3"` prints
  the BSB; add `--kjv` for the KJV. Copy it exactly. Never quote from memory.
- Quotes are 1–3 consecutive verses. You may trim with an ellipsis (…).
- References use forms the parser accepts: `Gen 12:1-3`, `Mark 1:9-11`,
  `Rom 3:21-26`, `Ruth 1`.

## Quizzes

- Questions test understanding of the idea, not trivia (avoid "how many years
  old was…" unless the number matters to the story).
- The correct answer must be supportable from the cited `ref` alone. Wrong
  choices must be clearly wrong from that passage, not just less good.
- Explanations are one or two sentences and say where the answer comes from.
- Mix question shapes: who/what/why, "which best describes", one "what does this
  show about…". 3–4 choices. Vary which index is correct.
- Question ids are short kebab-case and unique within the quiz (`q1`, `q2`…).

## Entities

- The shared stubs (adam, abraham, moses, jesus, paul, covenant, faith, plus
  Ruth's ruth, naomi, boaz, david, moab, bethlehem, loyalty, redemption) can be
  tagged by any batch. Only their **owner** may edit them:

  | Owner batch | May edit |
  | --- | --- |
  | Genesis | adam, abraham, covenant |
  | Mark | jesus |
  | Romans | paul, faith |
  | Ruth | ruth, naomi, boaz, david, moab, bethlehem, loyalty, redemption |
  | nobody this round | moses |

- Before creating any other entity, check that the file doesn't exist. Create
  only what your ideas actually tag. Ids are the common English name in
  kebab-case (`john-the-baptist`, `sea-of-galilee`).
- Place `location` needs a source and an honest `confidence`. Leave it out
  rather than guess; the M3 data import will fill it.
- Summaries are one line (≤ 220 characters), shown in tooltips.

## Sources

- **Open every source URL and check that it says what you cite it for.** Never
  cite from memory. Run `npm run check:links` before you finish.
- Prefer university, museum, publisher and reputable reference pages. Wikipedia
  may be cited as a reference but never copied.
- For traditions, cite a source from within that tradition where possible
  (e.g. Sefaria for Jewish texts, a church's own catechism page).
- Source ids are kebab-case and globally unique; reuse existing ids from
  `content/sources.json` and `content/sources/*.json` rather than adding
  duplicates.

## Balance

- Say what the text says; label interpretation and say whose it is.
- Where Catholic, Orthodox, Protestant (and Jewish, for the Hebrew Bible) readings
  differ in ways that matter, name each briefly and fairly. Romans especially:
  justification, faith and works, and Israel's place are read differently, and
  the content must not take a side.
- Genesis 1–11: don't place creation or the flood on an absolute timeline. Note
  that readers take these chapters in different ways (young-earth, old-earth,
  literary and theological readings) without ranking them.

## Done means

1. `npm run validate` reports **0 errors** and no warnings in your files.
2. `npx prettier --write` on your files; `npm run check:links` passes.
3. You touched only your batch's files (and entities you own or created).
4. Don't commit. Report back with: files created, any judgement calls, anything
   you were unsure of, and a 5-line summary of the batch for the human reviewer.
