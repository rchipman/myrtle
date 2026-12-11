# Job quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

181 questions: 10 need a fix, 0 small (explanation reaches past the ref), 171 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| job-chapter-4/q3 | Job 4:13 | ambiguous | 4:13 only describes night visions and deep sleep; the word that 'came secretly' to Eliphaz is in 4:12, so the printed verse does not say anything came to him. | ref: "Job 4:12-13" |
| job-chapter-6/q2 | Job 6:15 | ambiguous | 6:15 compares the brothers to wadis, 'seasonal streams that overflow'; the drying up is in 6:17, so 'Streams that dry up' is not in the printed verse (which says the opposite). | ref: "Job 6:15-17" (or change the choice to 'Seasonal streams (wadis)') |
| job-chapter-33/q2 | Job 33:15 | ambiguous | 33:15 is a fragment about dreams and night visions; that God speaks in them is stated in 33:14, outside the ref. | ref: "Job 33:14-16" |
| a-man-in-uz-quiz/q3 | Job 1:5 | unsupported | A claim about the whole book (no law of Moses or Israel) cannot be shown from 1:5, which only shows Job offering burnt offerings himself. | Rewrite as a passage question, e.g. 'Who offered burnt offerings for Job's children?' (answer: Job himself), or move the book-wide point into lesson text. |
| behemoth-and-leviathan-quiz/q4 | Job 40:15 | unsupported | 40:15 says only that Behemoth feeds on grass like an ox; the hippopotamus identification (and the crocodile in the explanation) is scholarly opinion not in the passage. | Rewrite as a passage question, e.g. 'What does God say Behemoth was made along with?' (answer: Job / 'along with you'), or drop it as a quiz item. |
| does-job-fear-god-for-nothing-quiz/q3 | Job 1:6 | unsupported | 1:6 gives no meaning for the Hebrew 'ha-satan'; the answer rests on outside language knowledge. | Rewrite as a passage question, e.g. 'Who came with the sons of God before the LORD?' (answer: Satan), or keep the word note as lesson text rather than a quiz item. |
| elihu-speaks-up-quiz/q4 | Job 32:1-6 | unsupported | 32:1-6 introduces Elihu but cannot show that he is absent from the opening chapters and from God's verdict in ch. 42; the scholarly-addition claim is outside the passage. | Rewrite as a passage question, e.g. 'Why was Elihu angry with Job?' (answer: he justified himself rather than God, 32:2), or drop it. |
| here-is-my-signature-quiz/q2 | Job 31:15 | ambiguous | 31:15 never mentions servants or fair treatment; 'them' refers back to the servants of 31:13-14, outside the ref. | ref: "Job 31:13-15" |
| i-know-that-my-redeemer-lives-quiz/q3 | Job 19:25 | unsupported | 19:25 uses 'Redeemer' but does not define the Hebrew 'goel' or say it is a family member who buys back land or defends. | Add a ref that shows the role, e.g. "Job 19:25; Ruth 4:4-6" or "Lev 25:25", or turn the definition into lesson text. |
| out-of-the-whirlwind-quiz/q2 | Job 38:4 | ambiguous | 38:4 has the foundations question but cannot show it was God's first; 38:2 ('Who is this who obscures My counsel...') comes before it. | Change the prompt to 'What did God ask Job about the foundations of the earth?' or widen ref to "Job 38:2-4" and drop 'first'. |
