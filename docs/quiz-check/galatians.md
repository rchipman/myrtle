# Galatians quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

54 questions: 5 need a fix, 0 small (explanation reaches past the ref), 49 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| abraham-and-the-curse-quiz/q3 | Gal 3:11 | unsupported | Gal 3:11 quotes 'The righteous will live by faith' but never names Habakkuk; the explanation's 'Habakkuk 2:4' is not in the printed verse. | ref: "Hab 2:4; Gal 3:11" |
| abraham-and-the-curse-quiz/q4 | Gal 3:13 | unsupported | Wrong answer is marked: 3:13 says Christ redeemed us 'by becoming a curse for us' (choice 1), but choice 2 'By rebuilding the temple' is marked. The explanation matches choice 1. | Mark choice [1] 'By becoming a curse for us' as the answer. |
| crucified-with-christ-quiz/q4 | Gal 2:16 | unsupported | Gal 2:16 says nothing about what New Perspective scholars think; the answer and the names Sanders, Dunn and Wright come only from the idea text (page 3). | Replace with a passage-based question, e.g. 'By what does Paul say no one will be justified?' (By works of the law, 2:16); or flag it as an idea-text question exempt from the scripture check. |
| right-hand-of-fellowship-quiz/q4 | Acts 11:27-30 | unsupported | Acts 11:27-30 describes the famine relief trip but says nothing about scholars matching it with Galatians 2 or about when the letter was written. | Replace with a passage-based question, e.g. 'Who carried the famine gifts to the elders?' (Barnabas and Saul, Acts 11:30); or flag it as an idea-text question exempt from the scripture check. |
| to-his-face-quiz/q4 | Gal 2:11 | unsupported | Gal 2:11 says nothing about Augustine, Jerome or a staged clash; this comes only from the idea text (page 4). | Replace with a passage-based question, e.g. 'Why does Paul say he opposed Cephas?' (Because he stood condemned, 2:11); or flag it as an idea-text question exempt from the scripture check. |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 36 questions, 1 not covered, 1 partly covered, 1 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| abraham-and-the-curse-quiz/q4 | no | no | As marked, the answer 'By rebuilding the temple' is nowhere in the idea. The correct answer 'By becoming a curse for us' (choice 1) is on page 2 and in the 3:13 quote. | Mark choice [1] as the answer; page 2 then fits. |
| hagar-and-sarah-quiz/q1 | partly | yes | Page 1 says Paul was ill when he first came to Galatia, but not that the illness was why he first preached there. | add to page 1: 'It was because of an illness that he first preached the gospel to them.' |
