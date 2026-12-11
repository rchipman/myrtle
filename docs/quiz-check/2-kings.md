# 2 Kings quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

141 questions: 6 need a fix, 0 small (explanation reaches past the ref), 135 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| 2-kings-chapter-9/q2 | 2Kgs 9:4 | unsupported | 9:4 only says the young prophet went to Ramoth-gilead; it does not mention Jehu, the army or the anointing (9:5-6). | ref: "2Kgs 9:4-6" |
| 2-kings-chapter-11/q2 | 2Kgs 11:12 | ambiguous | 11:12 says Jehoiada put the crown on him and 'presented him with the Testimony'; the prompt's 'put on Joash' does not match the passage's wording for the Testimony. | Prompt: 'Besides the crown, what did Jehoiada present to Joash?' |
| a-day-of-good-news-quiz/q2 | 2Kgs 7:6 | ambiguous | 7:6 gives the sound of a great army and their fear, but never says the Arameans fled; the flight is in 7:7. | ref: "2Kgs 7:6-7" |
| elisha-and-the-bears-quiz/q4 | 2Kgs 3:22 | ambiguous | 3:22 only says the water looked red as blood to the Moabites; it does not say they attacked the camp or why (3:23-24). | ref: "2Kgs 3:22-24" |
| is-there-no-god-in-israel-quiz/q2 | 2Kgs 1:10 | ambiguous | Prompt asks about the first two captains, but 1:10 covers only the first; the second captain's fate is in 1:12. | ref: "2Kgs 1:10-12" |
| naaman-is-healed-quiz/q1 | 2Kgs 5:3 | unsupported | 5:3 says only 'She said to her mistress'; that she was a young girl captured from Israel is in 5:2. | ref: "2Kgs 5:2-3" |
