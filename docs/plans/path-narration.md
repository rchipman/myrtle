# Path narration: the words the narrator says that the page doesn't (yet)

Rob (2026-12-13): once the path reviews came back clean, write the spoken
links for Watch mode: "the non visible words". Consider showing them too.
Verse lead-ins come from the cue scene summaries already written (the 5 Ws),
lightly reworked for the ear. All drafts, marked draft. Voicing waits on the
3¢ sample (docs/plans/whole-story.md).

## Where they live

`content/paths/narration/<path>.json`, one file per path:

```json
{
  "path": "whole-story",
  "status": "draft",
  "award": "Spoken before the path's award is read: 25 to 45 words.",
  "arcAwards": { "<arc id>": "Whole Story only: 20 to 40 words per arc award." },
  "stops": {
    "<stop id>": {
      "welcome": "Welcome back and where we are: 35 to 60 words.",
      "arcIntro": "Whole Story, the first stop of each arc: 40 to 70 words.",
      "picture": "What the sketch shows (and for a painting, who made it, when, one line of its story): 25 to 50 words.",
      "leadIns": { "Gen 28:15": "The scene in the 5 Ws, then 'Listen to Genesis chapter 28, verse 15.': 20 to 50 words." },
      "quizIntro": "Scholar, before the quiz: 6 to 15 words.",
      "explorerRecap": "Explorer, in place of the quiz: the main points again in new words, 60 to 90 words.",
      "handoff": "Pointing ahead: 12 to 30 words."
    }
  }
}
```

- `leadIns` has one entry for every quote the stop plays: its See it verse and
  each idea's quotes. Built from that verse's cue scene `summary`; the 9
  verses without one are written from the verse and the idea.
- The welcome is only heard when jumping back in (whole-story.md); going
  straight on starts with the hand-off's echo, so the welcome must not repeat
  the hand-off.
- Side stops: the welcome says we are stepping off the road; the hand-off goes
  back to the road ("Back to the road, and on to ...").
- The last road stop's hand-off points to the path test (Scholar) or the
  finished passport.
- Quiz explanations already exist in the quizzes; the narrator reads them.

## Showing them too

Each line is also reader copy, so it meets the same rules and can be shown:

| Line | Where it shows on the page |
| --- | --- |
| Lead-in | A small context line above each quote ("Before this verse"), in place of the tooltip-only summary |
| Picture | "About this picture" under the step's sketch, tap to open |
| Welcome | A "Where we left off" note at the top when a reader comes back |
| Explorer recap | An "In short" box at the end of the step in Explorer mode |
| Hand-off | The teaser line on the step's finish card, above "Next step" |
| Arc intro | The arc's title card on the board when the medallion crosses into it |
| All of them | Watch mode's captions and a transcript view |

Nothing is wired yet; this file is the plan for the content.

## Rules

Reader copy rules: grade 8 to 10, plain words, no em dashes, no gore.
Hard passages: name it, don't show it. Debated points in a plain clause,
interpretation attributed. Written for the ear: no parentheses, no
abbreviations, book names said in full ("First Kings"), references said as
"chapter 28, verses 16 to 17". Facts only from the step, its ideas, claims
and the cue summaries. Voice: between a grandmother storyteller and a lively
teacher (the narrator, Sulafat).

## Before a narration change goes to Rob's phone

Record it in an iPhone first: serve the copy
(`node ~/Dev/studio/kit/cloud-copy.mjs serve myrtle --port 3010`), then
`node ~/Dev/studio/kit/heavy.mjs run myrtle simulator -- npm run audio:iphone -- <stop>`.
Run it for any change to the word light, the narrator, name chips or the slide
a voice reads from; new clips alone don't need it. It films two minutes in the
Simulator's Safari and lists words left lit or never lit
(`scripts/audio/iphone-recording.ts`). Watch the film too: it is the only
picture of what an iPhone paints.
