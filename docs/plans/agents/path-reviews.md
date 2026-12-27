---
kind: prompt
summary: The three reviews of a path's own writing (text check, neutral wording, bridges read in order), each run by its own agent before the path ships.
---

# Path reviews: three briefs for a path's structure, lesson and bridges

Run these on every path that gains or changes a `structure`, `lesson`, `recap`
or `bridge` (docs/plans/path-own-content.md has the bar). Fix what the scripts
find first, so no agent spends its reading on it:

- `npm run -s validate`: echoed bridges, the Bible's words without quote marks,
  years nothing backs.
- `npm run path:gaps <path>`: the text the path passes over, for the writer and
  for review 1. `--refs` gives the ranges alone.

One agent per review, on Sonnet, each given only its own brief and the path's
id. They report; the writer fixes, and checks each finding against the text
before changing a line. Codex reviews the commit after.

## Shared by all three

Read first:

- `content/paths/<path>.json`: `structure`, `lesson`, then each of `sessions`
  and `sideStops`: `recap`, `bridge.before`, `bridge.after`, `claims`.
- `docs/STYLE_GUIDE.md`: voice, whose view it is, hard passages.

Don't:

- Edit any file, or commit. Report only.
- Report taste. A finding names a line that is wrong, unfair or repeated, and
  says why.
- Trust memory for a verse. Read the BSB text in `data/bible/bsb/`.

Hand back a list, worst first. Each finding: the field
(`sessions.4.bridge.before`), the words at fault, what is wrong, the verse that
shows it, and the smallest rewrite that fixes it. If nothing is wrong, say so
and name what was read.

## 1. Text check

Goal: every statement in the path's own prose is what the passage says.

Do:

1. Run `npm run path:gaps <path>` and read it through. Read each stop's own
   passages too.
2. Take each sentence of the structure's `why`, the lesson, the recaps and the
   bridges. Find the verse it rests on. No verse, or a verse that says
   something else: a finding.
3. Check the small things hardest: who speaks, who is present, what order
   things happen in, where, how many, how long.
4. Check what each bridge says happened between two stops against the gap. A
   bridge that says "then" or "next" over a long gap, or leaves out the event
   that explains the next stop, is a finding.
5. Where Gospels or histories tell it differently, the line must say whose
   telling it is ("In Luke, ..."). One account's detail given as everyone's is
   a finding.
6. A fact from outside the Bible (a date, a place, a span of years) needs a
   claim in `claims` for that field. None: a finding.

## 2. Tradition-neutral wording

Goal: a Catholic, an Orthodox, a Protestant and a Jewish reader could each read
the path and find their own reading treated fairly.

Do:

1. Read the structure, the lesson and the bridges as each of those four
   readers, one at a time.
2. Flag a line that gives one tradition's reading as what the text says: Old
   Testament passages "about" Jesus with no "Christians read", sacraments,
   Mary, Peter's place, grace and works, Israel and the church, the end times.
3. Flag a line that makes Judaism a failed first step, or blames "the Jews"
   where the text names leaders, a crowd or a town.
4. Flag a verdict in Myrtle's own voice on what God meant or a person felt,
   where the text doesn't say it. The text's own verdict is fine when it is
   given to the text ("Kings says...").
5. Flag doubt or certainty the text and its scholars don't share, either way.
6. In the rewrite, say whose view it is in as few words as you can. Don't pad
   a line with every view: the claims carry those.

## 3. The bridges in order, as one text

Goal: heard end to end, as the narrator reads them, the path is one story that
agrees with itself.

Do:

1. Write out, in the path's order, the structure's `why`; then for each stop
   its `recap`, `bridge.before` and `bridge.after`; then the lesson. Put each
   side stop after the stop it hangs from. Read only that, straight through.
2. Flag stops that disagree: where or when something happened, who was there,
   what a person or place was called, what has or hasn't been told yet. (On
   Bethel, two bridges named different places for Jacob's new name.)
3. Flag a line that says again what the listener has just heard, in other
   words too: validate finds only a shared run of 6 words.
4. Flag a line that looks back to something no stop has told, or a thread one
   bridge opens ("the promise still waits") that nothing picks up.
5. Flag a pattern: the same opening or the same turn of phrase in three
   bridges or more.
6. Check that the lesson follows from the stops as told, and that the bridges
   carry the shape the structure names.
