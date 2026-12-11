# 2 Thessalonians quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

27 questions: 5 need a fix, 0 small (explanation reaches past the ref), 22 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| 2-thessalonians-chapter-3/q2 | 2Thess 3:9 | ambiguous | 3:9 gives the reason ('an example for you to imitate') but only says 'this right'; that it is a right to support comes from 3:8, outside the ref, so the prompt's premise is not in the passage. | ref: "2Thess 3:8-9" |
| if-anyone-will-not-work-quiz/q3 | 2Thess 3:15 | ambiguous | 3:15 supports the answer, but 'him' is not identified there; the brother 'who will not listen' (does not obey the letter) is in 3:14, outside the ref. | ref: "2Thess 3:14-15" |
| the-man-of-lawlessness-quiz/q2 | 2Thess 2:4 | ambiguous | 2:4 says only 'He will ... seat himself in the temple of God'; the man of lawlessness is named in 2:3, outside the ref, so the prompt's premise is not in the passage. | ref: "2Thess 2:3-4" |
| what-restrains-quiz/q1 | 2Thess 2:6 | ambiguous | 2:6 says 'you know what is now restraining him' but never says who 'him' is; the lawless one is named in 2:3 and 2:8, outside the ref. | prompt: 'In 2:6, what does Paul say the readers already know?' (or ref: "2Thess 2:3-6") |
| what-restrains-quiz/q3 | 2Thess 2:6-7 | unsupported | 2:6-7 says nothing about Augustine; the question and the explanation's claims (City of God, Roman Empire guess) are history, not in the passage. | replace with a passage question, e.g. 'How long will the one who now restrains continue?' answer 'Until he is taken out of the way' (2:7); or drop the ref and treat it as an idea-only question |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 18 questions, 0 not covered, 0 partly covered, 0 with a page that doesn't point to the answer, 0 with no page set.
