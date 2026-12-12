# 1 Timothy quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

42 questions: 2 need a fix, 0 small (explanation reaches past the ref), 40 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| one-mediator-quiz/q1 | 1Tim 2:2 | ambiguous | 2:2 is a fragment: it never mentions prayer or 'everyone', so the prompt's contrast ('besides everyone in general ... for prayer') rests on 2:1, outside the ref. | ref: "1Tim 2:1-2" |
| women-in-worship-quiz/q2 | 1Tim 2:10 | ambiguous | 2:10 says only 'but with good deeds'; adorning and 'gold and pearls' are in 2:9, so the printed verse does not show what good deeds replace. | ref: "1Tim 2:9-10" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 24 questions, 0 not covered, 0 partly covered, 7 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| myths-and-endless-genealogies-quiz/q3 | yes | no | 'The law is good ... when it is used the right way' is on page 2; page 3 is the vice list. | page: 2 |
| the-love-of-money-quiz/q3 | yes | no | The rich being told to be 'rich in good works' is on page 4, not 3. | page: 4 |
| the-worst-of-sinners-quiz/q3 | yes | no | Page 3 names Hymenaeus and Alexander but only as having shipwrecked their faith; being handed over to Satan is on page 5. | page: 5 |
| widows-and-elders-quiz/q2 | yes | no | Enrollment at sixty or older is on page 3, not 2. | page: 3 |
| widows-and-elders-quiz/q3 | yes | no | 'The worker is worthy of his wages' is on page 4 (and in the 5:18 quote), not page 3. | page: 4 |
| women-in-worship-quiz/q2 | yes | no | 'Their beauty should be their good deeds' instead of gold and pearls is on page 1, not 2. | page: 1 |
| women-in-worship-quiz/q3 | yes | no | 'Adam was formed first' is on page 2; page 3 is about modern readings. | page: 2 |
