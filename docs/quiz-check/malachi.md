# Malachi quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

36 questions: 4 need a fix, 0 small (explanation reaches past the ref), 32 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| malachi-chapter-1/q2 | Mal 1:7 | ambiguous | 1:7 supports 'contemptible', but the passage only says 'you'; that the speakers are the priests is in 1:6, outside the ref. | ref: "Mal 1:6-7" |
| malachi-chapter-2/q1 | Mal 2:5 | ambiguous | 2:5 says 'My covenant with him' but never names Levi (named in 2:4), so the prompt's premise is not in the passage. | ref: "Mal 2:4-5" |
| malachi-chapter-3/q3 | Mal 3:17 | ambiguous | 3:17 says 'They will be Mine ... My treasured possession' but does not say who 'they' are; 'those who fear him' is 3:16. | ref: "Mal 3:16-17" |
| malachi-chapter-4/q3 | Mal 4:6 | ambiguous | 4:6 says only 'he will turn the hearts'; Elijah is named in 4:5, outside the ref. | ref: "Mal 4:5-6" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 24 questions, 0 not covered, 1 partly covered, 0 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| the-wife-of-your-youth-quiz/q4 | partly | yes | Page 4 says 'guard yourselves, and do not break faith' but never says 'in your spirit', and the 2:16 quote stops before that clause; the reader can only get there by elimination. | page 4: change to 'Malachi ends: guard yourselves in your spirit, and do not break faith.' |
