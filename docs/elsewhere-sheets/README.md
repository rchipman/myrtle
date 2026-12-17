# Elsewhere sheets: writing the world-event sheets in batches

Rob approved the event sheet (elsewhere-sheets, 2026-12-17): the other 156 events
an era or book page shows under Elsewhere in the world each get a sheet. This is
the brief for the job session that writes one batch. `units.json` lists the 8
batches, about 20 events each in date order.

## What a sheet is

One file per event, `content/event-sheets/<event id>.json`, in the shape of the
`EventSheet` schema in `src/lib/content/schema.ts` (read its comments). The two
written sheets are the models: `battle-of-marathon.json` and
`egyptian-hittite-peace-treaty.json`. Read both before you start, and open
`/glossary/event-battle-of-marathon` on your dev server to see how one reads.

The event itself (`content/world-events.json`) already gives the sheet its title,
date and certainty, place, power and picture. Read the event's entry first. The
sheet adds:

- `what`, `where`, `who`, `why`: the five Ws row, a few words each, within the
  schema's lengths. `why` is the Bible link in one line.
- `sections.short` (1 to 2 paragraphs): what happened, in a sentence or two.
- `sections.matters` (1 to 3): why it matters for the Bible's story, or what it
  set going there. Honest: where the link is distant (a Chinese dynasty, a
  Danish horn), say what the reader gains by setting it beside the Bible's story
  at that date, and never stretch it into a link no source makes.
- `sections.happened` (2 to 4): what happened, told plainly.
- `sections.when` (1 to 3): how the date is known and what is argued over. It
  must agree with the event's `year` and its certainty; where your sources
  disagree with the event's date, say so in your report, don't change the event.
- `people`: ids from `content/people` for people with entries the sheet names
  (often none outside the Bible's own people).
- `"status": "draft"`. No `figure` (no new pictures in this job).

Never edit `content/world-events.json`: other batches run beside you and the
pictures live there.

## Sources

Every paragraph ends with its `[^source-id]` footnotes, and every clause in it is
said by a page you opened. Sources go beyond Wikipedia: an ancient writer or the
site's excavators or a museum holding the object, and a modern historian, with
Wikipedia last if at all. Good openable kinds: museum object pages (British
Museum, the Met, Louvre, Penn, the Oriental Institute, national museums),
excavation and university pages, Livius (livius.org), CDLI, Perseus and
penelope.uchicago.edu for ancient writers, Britannica, the Bible Odyssey. A
book you cannot open online is never cited.

Open each page with WebFetch and confirm it says the thing. Never cite from
memory, never cite a page you did not open, never invent an author, a year or a
URL. A page that won't load is not cited. Reuse an existing source when Myrtle
has it (`grep -rn '<domain or path>' content/sources.json content/sources/`).
New entries go in `content/sources/event-sheets-<batch number>.json` (a JSON
array, the same shape as `content/sources/event-sheets-1.json`, `accessed`
today). Make each id name its page (`livius-marathon`, not `livius-1`) so
batches running at once don't collide.

Bible text: `[^bsb]` for a Bible reference, and any quote comes from
`npm run -s verse -- "Ezra 6:8"`, word for word. Never quote from memory.

## Voice

docs/CONTENT_BRIEF.md: short plain sentences, no jargon, no em dashes, no
"scholars agree" without a source that says so, debated points said as debated,
the reader decides. A scholar named in a sheet must be one the cited page shows
saying it (the named-scholar rule).

## The loop

1. For each event in your batch, in order: read the event, find and open the
   sources, write the sheet, `npm run -s validate` (0 errors).
2. Every 5 sheets, and for the last group however small, a fresh Sonnet sub-agent checks them read-only against
   this brief: it opens every cited page and reports each sentence no page
   backs, any date that disagrees with the event, any stretched Bible link,
   any quote that isn't word for word. Fix each finding and re-check the fixed
   sentence. Max one sub-agent at a time.
3. Commit each checked group (the last one too) with their sources: `Elsewhere sheets,
   batch <n>: <event titles, short> (elsewhere-sheets)`. Prettier first.
4. Post progress after each commit with `--done n --of n --unit sheets`.

Report at the end: the commits, sheets written, events skipped and why, any
date disagreement found. Rob gets counts only.
