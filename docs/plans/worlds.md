# Worlds: "The World of Jesus" and others

Rob, 2026-12-07:

> "id like a new type of path or exploration - we can workshop how it works,
> but its 'the world of jesus' which walks a user through the culture,
> architecture, music, games, clothing, industry, occupations, governments,
> social issues, and other culturally relevant information of jesus' time and
> where he lived - to help ground the user in the time, we can do one for any
> major player in the bible where we have enough info to paint an accurate
> and well rounded picture"

Rob, 2026-12-07, on the questions below:

> "lets include them in MVP, pick jesus and two others that give the most
> breadth of time - paul is the same-ish time as jesus so we coudl do the
> world of jesus and his apostles to include that"

**Decided:** Worlds are in the MVP, with three of them spread across time:

| World | When and where | Why this one |
| --- | --- | --- |
| **The World of Jesus and the Apostles** | Galilee and Judea, then the Roman cities of Acts, about 4 BC to AD 65 | The richest evidence; Paul's world folds in here |
| **The World of Daniel and Esther** | Babylon and Persia in the exile, about 600 to 450 BC | The middle of the story: empire, court life and exile |
| **The World of Moses** | New Kingdom Egypt and the wilderness, about 1400 to 1200 BC | The earliest era we can draw fully; Egypt is well documented, and the Exodus itself is framed as the story's setting, not proven by it |

My defaults for the other questions, until Rob says otherwise: Worlds are their
own section (/worlds), linked from paths, deep dives and the glossary; the
rooms have a suggested order but all are open; and each room is its own page.

## What it is

A **World** is a walk through daily life where and when one major figure
lived. It is not their story, which the paths and deep dives already tell.
It is the setting: what a house looked like, what people ate and wore, who
ran things, what work paid, and what people argued about.

How it fits with what Myrtle already has:

| | Answers | Shape |
| --- | --- | --- |
| Path | What happens, in order? | Sessions of key ideas, in story order |
| Deep dive | Who or what is this, from four angles? | One subject, four lenses |
| Then & Now | What did this one word or thing mean then? | One term |
| **World** | What was it like to live there, then? | Rooms of daily life, in any order |

## Proposed shape

A World has about 10 to 14 **rooms**, one per side of life, and the reader can
take them in any order. Each room is one page:

- **A picture first.** An archaeological photo, a museum object or an old
  painting from Commons, credited as now. No AI art without Rob's go-ahead.
- **Three to five short cards**, each one sourced claim with a certainty
  label, as key ideas have now. For example: "A denarius was about a day's
  pay for a labourer."
- **"In the Gospels"**: the verses where this shows up, so the setting lights
  up the text. Examples: the denarius in the vineyard parable (Matt 20:2),
  the roof dug through in Capernaum (Mark 2:4), the children playing the
  flute in the marketplace (Matt 11:16-17).
- **Then & Now links** for terms that already have entries, and glossary
  links for people and places.
- **One quiz question per room**: optional in Explorer, and counted in
  Scholar.

Rooms for **The World of Jesus and the Apostles** (Galilee and Judea, about
4 BC to AD 30, then the Roman cities of Acts). The apostles add rooms for the
roads and ships, the Greek city and its gods, households and slavery, and
letters:

1. **The land**: Galilee, Judea and Samaria, the lake, roads and distances.
2. **Who rules**: Rome, Herod's sons, prefects such as Pilate, the high
   priest and the Sanhedrin, and taxes and toll collectors.
3. **Home**: courtyard houses, flat roofs, lamps, and families living
   together.
4. **Food and the table**: bread, fish, olives and wine, reclining at meals,
   and purity at the table.
5. **Clothing**: tunic and cloak, fringes (tzitzit), sandals, and what cloth
   cost.
6. **Work**: fishing, farming, the tekton (builder or carpenter), shepherds,
   day labourers and their pay.
7. **Money**: denarius, lepton, shekel, the temple tax, debt, and the
   money-changers.
8. **The temple and the synagogue**: Herod's temple, feasts and pilgrimage,
   and the village synagogue.
9. **Groups and parties**: Pharisees, Sadducees, Essenes, zealots, Herodians
   and scribes.
10. **Clean and unclean**: ritual baths (mikva'ot), stone vessels, illness
    and touch.
11. **Women, children and family**: marriage, betrothal and inheritance.
12. **Music, games and feasts**: flute and lyre, weddings and mourning,
    children's games, and knucklebones and dice found in digs.
13. **Language and learning**: Aramaic, Hebrew, Greek and Latin, and who
    could read.
14. **The edges**: the poor, the sick, lepers, slaves, and Samaritans and
    Gentiles.

## Who gets a World

There is one per figure only where the evidence supports a full and fair
picture. Candidates, roughly by how much we know:

1. **Jesus**: first-century Galilee and Judea. Rich archaeology, plus
   Josephus and early rabbinic texts.
2. **Paul**: Greek and Roman cities, travel, guilds, households and slavery.
3. **Daniel and Esther**: the courts of Babylon and Persia.
4. **David**: Iron Age Judah, with the uncertainty said plainly.
5. **Moses**: New Kingdom Egypt, as the setting and not as proof of the
   story.
6. **Abraham**: the Middle Bronze Age Levant. The evidence is thin, so it
   might only be a short World, or none.

Where the evidence is thin, a room says so ("we know little about...") rather
than filling the gap.

## How it plugs in

- **Content**: `content/worlds/<id>/world.json` holds the figure, place, era,
  summary and room order. `content/worlds/<id>/rooms/<id>.json` holds each
  room, made of claims, refs, art and terms, using the existing claim and
  source schema.
- **Routes**: `/worlds` and `/worlds/<id>/<room>`, linked from the figure's
  deep dive, glossary entry and paths. For example, a stop in The Whole Story
  could link to "Step into the world of Jesus".
- **Progress and awards** (Rob, 2026-12-07: "the worlds can have a quiz for
  scholars but they are separate awards they earn and passport places to
  visit for an explorer outside of paths"):
  - Worlds sit outside the paths and have **their own awards**, apart from
    the book and path awards.
  - **Explorer**: each World is a **place to visit in the passport**, with
    its own page beside the 66 books. Its rooms count as views and
    explorations, and exploring every room stamps the page.
  - **Scholar**: each World has **a quiz**, made of the room questions plus a
    short World test, and passing it seals the page on the same tier rules.
  - The visuals wait on Rob, like the book stamp and seal.
- **In the suggested reading journey** (Rob: "part of the suggested reading
  journey - we can preface era changes with a review of the worlds"). When
  The Whole Story crosses into a World's era, it first offers that World:
  - before the Exodus, the World of Moses
  - before the exile, the World of Daniel and Esther
  - before the Gospels, the World of Jesus and the Apostles

  The World is a **suggested stop, not a lock**. In Explorer it is a
  "Step into the world first" card at the era change. In Scholar it is
  offered too, but never required, so the path's locks stay as they are.
  It also counts towards "currently reading" like any other started
  thing.
- **Map**: each World pins its places on the Atlas.
- **Elsewhere in the world** (Rob, 2026-12-07: "for the 'world of' pages,
  lets add an elsewhere in the world section that covers keys events in more
  detail... this ties it all together"). Each World ends with a section on
  what was happening elsewhere in its years: the events from
  content/world-events.json inside the World's span, each with its `detail`,
  its date, its region and a link to its pin on the Atlas
  (`/atlas?world=1&event=<id>`). The same events feed the date card's
  "Around the same time" and the Atlas, so one sourced list ties all three
  together and grows as each book is hydrated.

## Worlds in Beyond

Rob, 2026-12-07: "we can carry the worlds forward with the beyond section of
the site as well since the closer we get in time to now the more complete our
information will be"

After the three MVP Worlds, Worlds continue past the Bible, one for each
Beyond era, with fuller rooms as the evidence grows. Possible ones:

- the early church under Rome, about AD 100 to 400
- a monastery and its scriptorium, about 500 to 1200
- the age of print and the Reformation, about 1450 to 1600
- the King James translators' England, about 1600 to 1611

They take the same shape (rooms, passport places, the Scholar quiz) and are
offered at Beyond era changes as The Whole Story offers the biblical ones.
Not in the MVP unless Rob says so.

## Questions (answered above)

1. Should a World be **its own section** (`/worlds`), or a **new kind of path**
   listed with the others? I'd lean towards its own section, linked from the
   paths.
2. Should the rooms be taken in **any order**, or along a suggested route?
3. Is **one room per page** right, or should it be one long scrolling page
   with sections?
4. Should Worlds be part of the MVP, and if so, only Jesus, or Jesus and Paul?
