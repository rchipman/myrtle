# Myrtle writing style guide

Everyone who writes for Myrtle follows this guide, whether a person or a model. It covers writing; design rules (colour, layout, controls, art, awards, motion and words on screen) are in [design-system/RULES.md](design-system/RULES.md). `npm run validate` enforces the rules marked **(lint)**. A review checks the rest.

## Voice

- Use plain, warm, modern English, at about an **8th–10th grade reading level**. **(lint: Flesch–Kincaid, warning above 10.5)**
- Keep **paragraphs to 90 words or fewer**. **(lint: error)** Say one thing per paragraph.
- Write for a curious adult who may never have opened a Bible. Explain terms the first time they appear, such as *covenant*, *levirate*, or *Second Temple*.
- Be humble and precise. Good openings: "According to…", "Most archaeologists date…", "Tradition holds…", "This route is a reconstruction".
- Don't talk down to the reader. **(lint: "obviously", "of course", "clearly shows")**

## Say whose view it is

- **Describe what the text says.** Mark interpretation as interpretation: "Many Christians read this as…", "Jewish tradition emphasizes…".
- Where the major traditions differ in a way that matters, give each view briefly and fairly, without taking sides. The traditions are Catholic, Orthodox and Protestant, plus Jewish where relevant.
- No denominational advocacy, no politics, and no modern culture-war framing. Theme threads such as justice and equality stay grounded in the passages.
- Overstating is wrong in both directions. Don't present faith claims as disproven, and don't present debated history as proven.
- **Debated passages say so, and the reader decides** (Rob, 2026-12-09: "it's worth adding what is debated and let the reader decide"). Where scholars debate a passage, such as a section many early manuscripts lack (Mark 16:9-20, John 7:53-8:11), add one plain, neutral clause in summaries, notes and briefs ("Many early manuscripts lack this story."). Don't omit the passage and don't argue it. Every such passage gets the note.

## Hard passages: name it, don't show it

The Bible has harsh and horrible things in it. Myrtle doesn't dwell on them and doesn't sweep them under the rug (Rob, 2026-12-09). Every brief for reader copy (summaries, ideas, quizzes) carries these rules.

1. Say what happened in plain words, once (killed, beaten, enslaved, mothers ate their children). No vague cover phrases ("met rough treatment", "suffered").
2. No sensory or physical detail: one clause, then why it matters in the story.
3. Where the text itself judges the event (Judges 19's "no king" frame, Lamentations as grief), say so.
4. Numbers only when they carry the story.
5. Never "rape" or "raped" **(lint: error)**. Write "forced himself on her" in a story about one person (Dinah, Tamar, Judges 19) and "violated" in lists and oracles (Lamentations 5, Zechariah 14). "Sexual assault" read clinically and was dropped.
6. David and Bathsheba is abuse of power, not debated consent (Rob: "he was her king, it was abuse of power for sure").

Blurring reads as hiding; graphic detail reads as dwelling.

## Certainty and evidence

Every non-scripture factual statement is a **claim** with a certainty level. Write it as `{text, certainty, sources[]}` in the content file.

| Level                | Use when                                                         | Needs                                         |
| -------------------- | ---------------------------------------------------------------- | --------------------------------------------- |
| Scripture says       | the biblical text states it                                      | at least one passage in `refs`                |
| Historical consensus | mainstream historians and archaeologists broadly accept it       | at least one source                           |
| Debated              | credible scholars disagree                                       | at least one source and at least 2 `positions` |
| Tradition            | it comes from later religious tradition and is not independently verified | at least one source              |
| Speculative          | it is a reconstruction or an informed guess                      | at least one source                           |

- "Scripture says" is a statement about the text, not a historical verdict.
- Don't present contested dates, authorship or historicity as settled. Give the traditional view and note the debate in the book's context card.
- Banned phrasings that overstate certainty **(lint: error)**:
  - *undoubtedly*, *unquestionably*, *indisputably*, *beyond doubt*, *without doubt*
  - *proves that*
  - *scholars agree*, *most scholars agree*, *everyone knows*

  If something really is consensus, make it a consensus claim with sources.
- Loaded words for faith claims, such as *myth*, *legend* and *fable*, are allowed only when you attribute or define them **(lint: warning)**.
- Don't put bare dates in prose ("in 1446 BC") **(lint: warning)**. Hedge the date ("about…") or put it in a dated claim or a `time` tag, with a range and a certainty level.

## Sources

- Prefer primary sources and reputable scholarship: museum collection pages, excavation reports, academic publishers, peer-reviewed articles and university resources. Next best are major encyclopedias and reputable reference works. Avoid unsourced blogs.
- Every source goes in `content/sources.json` with title, author or organization, year, URL, access date and type. **Open the page and check that it says what we cite it for before adding it.** Never cite from memory.
- You may cite Wikipedia as a reference, but never copy its prose, because it is CC BY-SA. Don't cite a page we cannot fetch and check (for example, Britannica blocks automated access).

## Quotations

- A quotation is 1–3 verses, **verbatim**, from the BSB or the KJV, always with its reference. It goes in a `quotes` entry, never inline. The validator checks it word for word against `data/bible/` **(lint: error)**. Only whitespace and the style of quotation marks may differ.
- Use an ellipsis (… or ...) to mark words you leave out. Each remaining piece must appear in order, exactly as printed.
- Never paraphrase inside quotation marks. A long quoted run inside prose is flagged **(lint: warning)**; move it to a Quote block.
- No other translations, because they are under copyright.

## Feedback tone: encouragement, never punishment

Myrtle is glad the reader is learning. It never scolds them for a mistake.
This applies to quizzes, reviews, the journey, celebrations and errors.

- A wrong answer is part of learning. Say "Not quite", then show the answer
  and where it comes from. Never use "Wrong", "Failed" or "Incorrect" in
  visible copy (screen-reader labels may say "not the answer").
- Count what the reader has done ("You've collected 12 cards"), not what is
  missing ("46 cards left"). Uncollected cards are invitations.
- A review that isn't passed yet is "Let's go over these once more", not a
  fail. Retakes are immediate, unlimited and never cost XP.
- Nothing earned is ever taken away. No streak-loss guilt: a broken streak is
  "Welcome back", and the longest streak stays on record.
- No red alarm styling for mistakes; use the quiet ink and gilt palette.

## Mechanics

- Dates use **BC / AD**: "about 1000 BC", "AD 30". **(lint: BCE/CE is an error)** An optional BCE/CE display setting comes later. Years in data are integers: negative for BC, positive for AD, and there is no year 0.
- References look like "Ruth 1:16–17" or "Genesis 12:1–3; 15:5". The app formats them for display, so in content files write any form the parser accepts ("Ruth 1:16-17", "Gen 12:1-3").
- Names follow the BSB spelling, with alternatives listed in `aliases`.
- Use an em dash sparingly, and never at the start of a line.
- Use sentence case for headings and titles: "Loyalty in a foreign land".

## Status

All new content is `status: "draft"`. Only Rob can set `approved`. Drafts appear in development builds only.
