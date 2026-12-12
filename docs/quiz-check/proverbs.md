# Proverbs quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

152 questions: 5 need a fix, 0 small (explanation reaches past the ref), 147 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| proverbs-chapter-4/q1 | Prov 4:4 | ambiguous | 4:4 says only 'he taught me'; that 'he' is the speaker's father, and 'when he was young', are both in 4:3, outside the ref. | ref: "Prov 4:3-4" |
| proverbs-chapter-8/q2 | Prov 8:15 | ambiguous | 8:15 says 'By me kings reign' but never names the speaker; the marked answer 'By Wisdom' depends on 8:12 ('I, wisdom'). | ref: "Prov 8:12; 8:15" |
| proverbs-chapter-30/q2 | Prov 30:8 | ambiguous | The 'two things' framing is from 30:7 and Agur is named only in 30:1; 30:8 alone reads as three requests (falsehood far away, neither poverty nor riches, my portion of bread). | ref: "Prov 30:7-8" |
| train-up-a-child-quiz/q3 | Prov 22:6 | unsupported | Asks what Rashi says; 22:6 contains nothing about Rashi or 'good or bad' training, so the marked answer comes from commentary, not the passage. | Rewrite to ask from the verse, e.g. 'What will a child trained in the way he should go do when he is old?' with answer 'Not depart from it', or drop the question. |
| wisdom-and-folly-set-their-tables-quiz/q4 | Prov 9:1 | unsupported | Asks what Rashi says the seven pillars are; 9:1 says nothing about Creation days, so the answer rests on commentary outside the passage. | Rewrite from the passage, e.g. 'What has Wisdom built?' with answer 'Her house' (9:1), or drop the question. |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 59 questions, 0 not covered, 0 partly covered, 2 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| answer-a-fool-quiz/q3 | yes | no | The reason (answer him, or he will think himself wise) is on page 1 (and in the 26:4-5 quote); page 2 is about the Talmud and Rashi and does not give it. | page: 1 |
| answer-a-fool-quiz/q4 | yes | no | 'As a dog returns to its vomit' is on page 4 (and in the 26:11 quote); page 3 only says the chapter is full of fools. | page: 4 |
