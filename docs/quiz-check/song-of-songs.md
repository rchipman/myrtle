# Song Of Songs quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

59 questions: 4 need a fix, 2 small (explanation reaches past the ref), 53 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| do-not-stir-up-love-quiz/q1 | Song 8:4 | unsupported | 8:4 shows the charge only once; nothing in the printed verse establishes that it is given three times. | ref: "Song 2:7; 3:5; 8:4"; explanation: 'The charge appears in 2:7, 3:5 and 8:4.' |
| the-night-search-quiz/q3 | Song 5:6 | ambiguous | 5:6 supports 'he had turned and gone', but the passage mentions no door and no 'second time', so the prompt's premise is not in the text and may confuse. | prompt: 'In 5:6, what had happened when she opened for her beloved?' (or ref: "Song 5:2-6" and drop 'the second time') |
| the-song-of-songs-quiz/q3 | Song 1:5 | unsupported | In 1:5 the woman only addresses the daughters of Jerusalem; the verse does not show them answering the lovers or acting as a chorus. | prompt: 'Whom does the woman address in 1:5?' (or widen the ref to verses where the daughters of Jerusalem speak) |
| the-song-of-songs-quiz/q4 | Song 1:1 | unsupported | 1:1 says nothing about any rabbi; 'Akiva' rests entirely on outside tradition, and the explanation just repeats 1:1. | Replace with a passage-based question, e.g. 'Whose Song of Songs does 1:1 say this is?' (answer: Solomon's), or drop the question. |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| song-of-songs-chapter-2/q3 | Song 2:11 | supported | Answer 'the winter' is in 2:11, but the prompt's 'so that the flowers appear' comes from 2:12, outside the ref. | ref: "Song 2:11-12" |
| song-of-songs-chapter-3/q2 | Song 3:7 | supported | 'Solomon's carriage' is in 3:7, but the prompt's 'comes up from the wilderness' is from 3:6, outside the ref. | ref: "Song 3:6-7" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 35 questions, 1 not covered, 0 partly covered, 0 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| a-garden-locked-quiz/q3 | no | yes | Page 3 only says she invites 'the winds' to blow and spread the garden's fragrance; it never names the north and south winds, and 4:16 is not among the quotes. | add to page 3: 'She calls, "Awake, O north wind, and come, O south wind," to blow on her garden and spread the fragrance of its spices.' |
