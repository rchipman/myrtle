# Micah quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

53 questions: 3 need a fix, 0 small (explanation reaches past the ref), 50 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| bethlehem-ephrathah-quiz/q4 | Matt 2:4 | unsupported | Matt 2:4 says only 'he asked them'; Herod is named in 2:3, outside the ref. | ref: "Matt 2:3-4" |
| the-lord-comes-down-quiz/q4 | Mic 1:9 | ambiguous | 1:9 speaks of 'her wound' but never names Samaria, so the prompt's 'Samaria's wound' is not in the passage (Samaria is named in 1:6). | ref: "Mic 1:6-9" |
| zion-plowed-like-a-field-quiz/q4 | Jer 26:19 | ambiguous | Jer 26:19 says Hezekiah did not put 'him' to death; that 'him' is Micah is only in 26:18, outside the ref. | ref: "Jer 26:18-19" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 32 questions, 0 not covered, 0 partly covered, 1 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| tell-it-not-in-gath-quiz/q1 | yes | no | Page 1 never mentions Gath; 'Tell it not in Gath' is on page 4 (and in the Mic 1:10 quote). | page: 4 |
