# Nehemiah quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

82 questions: 4 need a fix, 0 small (explanation reaches past the ref), 78 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| nehemiah-chapter-2/q3 | Neh 2:12 | ambiguous | 2:12 says only that he set out at night with a few men; looking over the broken walls is in 2:13, outside the ref. | ref: "Neh 2:12-13" |
| nehemiah-chapter-12/q2 | Neh 12:31 | ambiguous | Prompt asks where 'the choirs' marched, but 12:31 describes the route of only one choir; the second choir's route is 12:38. | ref: "Neh 12:31; 12:38", or prompt: 'Where was the first choir to proceed?' |
| nehemiah-chapter-13/q1 | Neh 13:5 | ambiguous | 13:5 never names Eliashib (13:4) and does not say the room was in the house of God (13:4, 13:7); it only says a large room was prepared for Tobiah. | ref: "Neh 13:4-5" |
| let-us-start-rebuilding-quiz/q1 | Neh 2:12 | ambiguous | 2:12 says he set out at night with a few men but never says he inspected the walls; that is 2:13. | ref: "Neh 2:12-13" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 43 questions, 0 not covered, 1 partly covered, 0 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| a-forgiving-god-quiz/q2 | partly | yes | Page 2 only says the prayer recalls 'manna and water in the wilderness'. It never says 'bread from heaven' or links it to their hunger, so the reader must know that manna is the bread from heaven. 9:15 is not among the quotes. | page 2: change 'manna and water in the wilderness' to 'bread from heaven when they were hungry and water from the rock when they were thirsty' |
