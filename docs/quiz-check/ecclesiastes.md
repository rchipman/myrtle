# Ecclesiastes quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

85 questions: 7 need a fix, 3 small (explanation reaches past the ref), 75 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| ecclesiastes-chapter-2/q1 | Eccl 2:1 | ambiguous | Eccl 2:1 says he tested himself with pleasure but nothing in the verse says this was 'first'. | Rewrite prompt: 'What did the Teacher test himself with in 2:1?' |
| a-time-for-everything-quiz/q3 | Eccl 3:8 | ambiguous | With only 3:8 printed, the passage cannot show that this line ends the poem, and 3:8 also opens with 'a time to love and a time to hate'. | ref: "Eccl 3:1-8" |
| a-time-for-everything-quiz/q4 | Eccl 3:1-8 | unsupported | Eccl 3:1-8 says nothing about the Byrds, 1965 or any song; the question and explanation rely entirely on outside knowledge. | Replace with a passage-based question, e.g. 'What is there a time to gather together, according to 3:5?' -> 'Stones'. |
| eat-your-bread-with-joy-quiz/q4 | Eccl 9:7-9 | unsupported | Eccl 9:7-9 never mentions Gilgamesh, a tavern keeper or Siduri; the answer and explanation come from outside the passage. | Replace with a passage-based question, e.g. 'What should you never spare for your head (9:8)?' -> 'Oil'. |
| futility-of-futilities-quiz/q3 | Eccl 1:2 | unsupported | Eccl 1:2 in the BSB says only 'futile'; the Hebrew word hevel and its sense 'breath or vapor' are not in the printed text. | Replace with 'How many times does the Teacher say futility in 1:2?' or another question answerable from the verse, or drop it. |
| remember-your-creator-quiz/q4 | Eccl 12:3 | unsupported | Eccl 12:3 does not say what the grinders stand for, and Rashi is not mentioned; the answer rests on a commentary. | Replace with 'Why do those grinding cease in 12:3?' -> 'Because they are few'. |
| two-are-better-than-one-quiz/q2 | Eccl 4:8 | unsupported | Eccl 4:8 as printed quotes the man's question 'For whom do I toil...?' and never says he 'never asks' it, so the prompt contradicts the passage. | Rewrite prompt: 'What question does the man who is all alone ask in 4:8?' |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| ecclesiastes-chapter-4/q1 | Eccl 4:3 | supported | The prompt's 'both the dead and the living' comes from 4:2; 4:3 says only 'better than both'. | ref: "Eccl 4:2-3" |
| cast-your-bread-on-the-waters-quiz/q1 | Eccl 9:15 | supported | The prompt's 'small city under siege' comes from 9:14; 9:15 only says 'the city'. | ref: "Eccl 9:14-15" |
| the-kings-experiment-quiz/q2 | Eccl 2:4-5 | supported | The prompt's 'to test pleasure' is from 2:1, outside the printed 2:4-5. | ref: "Eccl 2:1; 2:4-5" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 49 questions, 0 not covered, 0 partly covered, 1 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| a-time-for-everything-quiz/q3 | yes | no | The answer is on page 1, whose list of pairs ends with 'for war and for peace'. Page 2 only mentions 'a time to kill, a time to hate' and does not give the last pair. | page: 1 |
