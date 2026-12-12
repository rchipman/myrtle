# The Whole Story: rewrite, narration and guided playback

Rob (9 December 2026): once every book is hydrated, rewrite The Whole Story
so it feels coherent from end to end. Outline first, agree it, then write,
then narrate with Gemini and wire the interface to follow the voice.

## Order of work

1. **Outline**: agreed 2026-12-11, see docs/plans/whole-story-outline.md (29 sessions, 11 side stops, a passport). Originally: One document: the 7 arcs,
   every session's title, its one-line point, the ideas and verses it draws
   on, its spotlight person or place, its picture, and the thread that ties it
   to the session before and after. Rob reviews and changes it before any
   writing.
2. **Write** the sessions from the agreed outline, all four Gospels for the
   Jesus arc (today it draws only on Mark), the existing 8 Genesis sessions
   reworked to fit. Drafts ship marked draft.
3. **Script**: every session gets a narration script alongside its text (see
   below). Rob hears a sample session before the rest are voiced.
4. **Voice** with Gemini TTS through Batch: one narrator (Sulafat, a style
   between grandmother storyteller and lively teacher). Bible quotes are not
   voiced by Gemini: they play Bob Souer's BSB narration from the verse
   timings already in data/audio/bsb.
5. **Guided playback**: the interface follows the voice.
6. **Ambience**: a scene vignette, music and sound bed per session, ducked
   under the voice.

## Arcs (draft, agreed in principle)

| Arc | Title                     | Covers                           | Sessions  |
| --- | ------------------------- | -------------------------------- | --------- |
| 1   | In the Beginning          | Creation, the patriarchs         | about 8   |
| 2   | Out of Egypt              | Exodus to the edge of the land   | about 5   |
| 3   | A Land and a King         | Joshua, judges, Saul, David      | about 6   |
| 4   | Kingdoms Fall and Rise    | Divided kingdom, exile, return   | about 6   |
| 5   | The King Has Come         | The Gospels                      | about 8   |
| 6   | To the Ends of the Earth  | Acts and the letters             | about 5   |
| 7   | All Things New            | Revelation                       | about 2   |

Each arc earns its own award (meaning card and verse); the Whole Story award
stays as the award for finishing all seven. The board shows "Arc N of 7".
Session URLs stay `/path/<session>`.

## What the narrator says (beyond the written text)

The script is the session text plus short spoken links the reader never sees
written down:

- **Welcome back and recap**: only when the reader is jumping back in (a new
  visit, or opening a session that isn't the next one after the session they
  just finished). Going straight on from the last session skips it and starts
  with the hand-off. Rob loves the idea; it just shouldn't repeat itself.
- **Quote lead-ins**: "Listen to Genesis chapter 1, verse 31." Then the BSB
  narration plays the exact verses.
- **Pictures**: what the painting or image shows, who made it and when, and
  one line of its history.
- **Quiz** (Scholar; Explorer hears a recap instead, see below): an introduction ("Let's see what stuck"), and after each answer a
  short reinforcement of why the right answer is right, for right and wrong
  choices alike.
- **Reflect**: the question read aloud, then a pause.
- **Award**: a voiced moment for each arc award and the final award, reading
  its meaning and verse.
- **Hand-off**: a line pointing ahead to the next session.

Generated lines follow the reader copy rules: grade 8 to 10, no em dashes,
no gore, drafts marked draft.

## Guided playback (code)

- **Script format**: each session gets a list of steps. Each step names what
  is on screen (title, idea card, picture, verse, quiz question, reflect,
  award) and what plays (a narrator clip, or a BSB verse range).
- **Player**: plays steps in order, advances the slides as each clip ends,
  highlights the verse words in time with the BSB timings, waits on quiz
  questions and reflect, and resumes after the reader answers.
- **Controls**: play and pause, back and forward a step, a captions view,
  and a way to read without the voice. Progress counts the same either way.
- **Audio files**: narrator clips stored per session and step, so a changed
  line only revoices that clip.
- **Ambience**: the session's sound bed under the voice, lowered while
  anyone speaks.

## Explorer and Scholar in Watch mode

Rob (9 December 2026): the reader's Explorer or Scholar choice shapes how
the path plays.

- **Explorer**: plays straight through with no stops. Where the quiz would
  be, the narrator gives a brief recap of the main points instead (short,
  and worded so it doesn't just repeat the session). The quiz is skipped.
- **Scholar**: the narrator introduces the quiz and reads each question and
  its answers aloud, then the player pauses for the reader to choose. After
  each choice the narrator says why the right answer is right, then carries
  on.
- So each session's script needs both a recap (Explorer) and the quiz lines
  (Scholar): an introduction, each question with its answers, and a line of
  reinforcement per question.

## The Atlas inside the path

Rob (9 December 2026): the path gets a Watch mode like the Atlas, and the
Atlas should be part of the "where" and "when" of each step, not a separate
trip.

- **Map inset**: a small live map in a corner of the path screen. Each step
  can name places, a journey, an era and a year; as the narrator reaches it,
  the map flies there, draws the journey and moves the timeline. Tap it to
  open it large.
- **Full Atlas and back**: opening the Atlas from a step lands on that era,
  place and moment (the Atlas already takes `?era=` and `?focus=`; add
  `?moment=` and `?from=`), and shows a "Back to the path" chip that returns
  to the same step. Narration pauses while away and resumes on return.
- **Watch mode for the path**: the session plays full screen like the
  Atlas's Watch mode: letterbox, the verse as a subtitle, the scene or the
  map behind, the narrator and sound bed. The script decides which is
  behind each step: the painting, the scene vignette, or the map.
- **Script fields**: each step can carry `map: {era, year, places, journey}`
  so the same data drives the inset, the full Atlas link and Watch mode.
- Build the map pieces as one shared component so the Atlas, the path and
  the era front doors all use it.

## Pictures for each stop (Rob, 2026-12-09)

One sketch per path stop, in the site's unfinished sketch style (faceless figures, charcoal lines, blocked-in colour), made with Gemini Flash through `scripts/art/batch.mjs`. Each sketch has an openly licensed painting from Wikimedia Commons as its swap, shown when the reader turns AI art off. Decide the stops' pictures once the outline is agreed.

This is part of retiring all Nano Banana Pro art for one consistent style: the painted hero scenes the paths use now are redone as sketches, and the AI art setting becomes on/off instead of all, sketches or off. A test on 2026-12-09 (Red Sea, nativity, Moses, Jesus) showed Flash handles the style well; scenes take two to four tries, about $0.03 a try in batch.

## Cost

A 3½-minute session cost about 5 cents to voice at full price, and Batch
halves it. About 40 sessions with the extra spoken links is a few dollars.
