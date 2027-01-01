# Debates: where scholars disagree

Rob, 2026-12-09: "it's worth adding what is debated and let the reader decide",
then: "Might make sense to have a one sheet style page or overview page for
scholarly disagreements that talk through the sides and then link to that page
from the did you know tooltip with a 'learn more' link".

The status of this doc is an outline for Rob, not locked.

**Where it lives: Beyond.** Rob, 2026-12-09: "Could be part of the beyond content". So it sits beside How We Got the Bible and the books outside the 66, and it is shaped in the Beyond planning session (after the non-Beyond MVP). The URLs below become /beyond/debates and /beyond/debates/[id].

**Rooms show the views themselves (2026-12-31).** Beyond is now planned as museum
rooms, one per era (docs/plans/beyond.md). Where people of an era disagreed, or
scholars of it still do, the room shows each side where the question comes up, by
the same rules as below. Whether these ten debates keep pages of their own is
still open.

## What it is

- **An overview page, /debates.** It is the front door for every debate, grouped by kind (below). Each debate gets a row with its question, its passages and a one-line "what's at stake".
- **One page per debate, /debates/[id].** It is shaped like a one sheet, so it reads like the rest of the glossary.
- **It is linked from:**
  - the "Did you know?" note in the reader and on quotes (src/lib/bible/text-notes.ts), as "Learn more"
  - the "Date debated" mark on /read
  - scene summaries and one sheets that say "scholars debate"
  - the books a debate touches (the opened book's "Read more")

## Rules

- **Let the reader decide.** No page names a winner. Each side gets about the same space and its strongest case, stated as its own scholars would put it.
- **"Most scholars" only where it's true and sourced.** Where there is a broad consensus, say so plainly, then give the minority view its full case.
- **Every claim is sourced**, as on the one sheets. Any manuscript, early writer or dig the page names is cited.
- **Say what is and isn't at stake.** For example: "No teaching of the church rests on this passage alone", where the sources support it.
- Reader copy as everywhere: grade 8 to 10, no em dashes, no gore. The page shows the draft mark until it is reviewed.

## One debate page

1. **The question,** asked plainly. For example: "Did Mark's Gospel end at 16:8?"
2. **The type line.** For example: "Text · Mark 16:9-20 · Debated since the 1800s".
3. **In short.** Three or four sentences a reader can stop after.
4. **The passage,** quoted in BSB and KJV, with the note the reader sees.
5. **Why it matters.** What would change and what wouldn't.
6. **The evidence.** Laid out without leaning either way:
   - manuscripts, with their names and dates
   - early writers who quote it or don't
   - style and vocabulary
   - archaeology or outside history, where relevant
7. **The sides.** Two to four positions, each with:
   - its name
   - who holds it (traditions and scholars, not a head count)
   - its strongest reasons
   - how it answers the other side
8. **Where it stands today.** The rough state of the field, honestly hedged.
9. **How Bibles handle it.** The BSB, the KJV and others print it plainly, in brackets, in a footnote or not at all. This is also where to explain that the KJV and modern translations work from different Greek texts.
10. **Through history.** When and how the question came up. For example: Erasmus and the Johannine Comma, or the great 1800s manuscript finds.
11. **You decide.** A closing question for the Journal. For example: "Which evidence weighs most with you?" It gets no score, and no answer is "right".
12. **Same bottom as the sheets:** In the Bible (the passages), Connected (people, books and other debates), Sources.

## Kinds of debate, with candidates

**Which words are original (text).** This is the first wave, because each item already has a "Did you know?" note waiting for its "Learn more":

- The ending of Mark (16:9-20)
- The woman caught in adultery (John 7:53-8:11)
- The angel and the bloody sweat (Luke 22:43-44)
- The Johannine Comma (1 John 5:7-8, KJV)
- Why some KJV verses are missing from modern Bibles. This is one page for the 16 verses, and it explains the Textus Receptus and the critical text.

**When and by whom (dates and authors):**

- The date of the Exodus (early or late). It already carries the /read "Date debated" mark.
- Who wrote the first five books (Moses, or sources gathered later)
- One Isaiah or more (chapters 40 to 66)
- The date of Daniel (the 500s BC or the 160s BC), including who Daniel 11's kings are
- Paul's debated letters (Ephesians, Colossians, 2 Thessalonians, and 1 and 2 Timothy with Titus)
- Who wrote Hebrews
- Who wrote 2 Peter
- How Matthew, Mark and Luke relate (the Synoptic problem)
- Who wrote John's Gospel

**What it means (interpretation).** The aim is not to rule on doctrine, only to show the main readings:

- The days of Genesis 1
- The "sons of God" in Genesis 6
- "Virgin" or "young woman" in Isaiah 7:14
- The "gods" of Psalm 82
- Whose words John 3:16-21 are: Jesus or the writer
- The "I" of Romans 7

**What happened (history and archaeology):**

- The walls of Jericho
- How large David's kingdom was
- Quirinius and the census of Luke 2
- The Flood and other ancient flood stories

## Building it

- **Content:** content/debates/<id>.json, with the same claim and source shapes as the one sheets. Add a `debate` field to a TextNote, so the note's "Learn more" link appears once the page exists.
- **Writing:** an Opus agent per debate. A Sonnet agent does the source research first, and writes nothing for readers.
- **MVP target:** the 5 text debates, plus 5 more picked from the other kinds (Rob to pick). That makes 10.

## Questions for Rob

- Should the name be "Debates", "Where scholars disagree", or something else?
- Should "You decide" save the reader's answer in the Journal, or stay a plain prompt?
- Which 5 non-text debates go first?

## A companion page: the original languages

Rob, 2026-12-09: "a page dedicated to the Greek and Hebrew original text and how the translations were decided and why scholars learn their original languages and how it impacts how passages can be read - also in beyond".

It sits beside the debates in Beyond, and the text debates link to it. A first outline:

1. **In short.** The Old Testament is mostly Hebrew, with some Aramaic; the New Testament is Greek. Every English Bible is a translation.
2. **The languages.** What each one is, who spoke it and when, with the alphabet and a sample verse in each, read aloud where we can source it.
3. **From manuscripts to a printed text.** The Masoretic text, the Dead Sea Scrolls, the Septuagint, the Greek manuscripts, and how editors compare them. The Textus Receptus behind the KJV, and the critical text behind the BSB.
4. **How translators decide.** Word for word or thought for thought, with the same verse in several Bibles side by side. Why the BSB and the KJV choose as they do.
5. **Why scholars learn the languages.** What a reader of the original can see that a translation has to choose for them.
6. **Where the original changes the reading.** About 8 short case studies:
   - "Elohim", a plural form used for the one God
   - "hesed": steadfast love, kindness or mercy
   - "nephesh": soul, life or throat
   - "virgin" or "young woman" in Isaiah 7:14
   - the "Word" (logos) in John 1
   - "agape" and "phileo" in John 21
   - Hebrew wordplay that English loses (Adam and adamah)
   - verb tenses in Greek that English flattens
7. **Try it.** Tap a word in the reader to see the original. This is a later feature, and the page links to it once it exists.
8. **Sources.**

The rules are the same as for the debates: sourced, grade 8 to 10, the reader decides where the meaning is disputed.
