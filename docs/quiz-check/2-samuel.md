# 2 Samuel quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

132 questions: 5 need a fix, 1 small (explanation reaches past the ref), 126 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| 2-samuel-chapter-14/q3 | 2Sam 14:30 | ambiguous | 14:30 shows Absalom having Joab's field burned, but not that this was to summon Joab or that Joab then came (14:29, 14:31). | ref: "2Sam 14:29-31" |
| 2-samuel-chapter-23/q1 | 2Sam 23:4 | ambiguous | 23:4 begins mid-sentence ('is like the light...'); the just ruler it describes is named only in 23:3, so the passage alone does not say what is being compared. | ref: "2Sam 23:3-4" (as in water-from-bethlehem-quiz/q4) |
| davids-son-quiz/q1 | 2Sam 7:1-2 | ambiguous | 7:1-2 only has David contrast his cedar house with the ark's tent; it never says he wanted to build a house for God (that comes in 7:5). | ref: "2Sam 7:1-5", or reword prompt to 'What troubled David when he spoke to Nathan?' with answer 'The ark of God remained in a tent' |
| how-the-mighty-have-fallen-quiz/q2 | 2Sam 1:19 | unsupported | 1:19 shows 'How the mighty have fallen' only once, so the passage cannot show it is repeated three times; distractor 'Tell it not in Gath' (1:20) is also not in the printed text. | ref: "2Sam 1:19; 1:25; 1:27" |
| the-sword-in-davids-house-quiz/q3 | 2Sam 13:23 | ambiguous | 13:23 gives 'two years later' for Absalom's invitation to the king's sons, but says nothing about Amnon being killed (13:28-29). | ref: "2Sam 13:23; 13:28-29" |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| 2-samuel-chapter-14/q1 | 2Sam 14:2 | supported | Explanation's 'he put the words in her mouth' is 14:3, outside the ref; 14:2 also does not say she was sent to speak to the king about Absalom. | ref: "2Sam 14:2-3" |
