# Ruth quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

48 questions: 9 need a fix, 4 small (explanation reaches past the ref), 35 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| call-me-mara-quiz/q2 | Ruth 1:3-5 | ambiguous | Asks what 'went away full but came back empty' meant, but the ref (1:3-5) does not contain that saying (1:21). The explanation's 'only Ruth came back' is 1:22. | ref: "Ruth 1:3-5; 1:21-22" |
| edges-of-the-field-quiz/q3 | Deut 24:19 | unsupported | Deut 24:19 says nothing about Ruth; the explanation leans on Ruth 1:4-5, which is not cited. | ref: "Deut 24:19; Ruth 1:4-5" |
| hesed-quiz/q4 | Ruth 1:16-17 | ambiguous | 'When she had nothing to gain' and 'at real cost to herself' are interpretation; 1:16-17 shows the vow, not the cost. The two wrong choices are not in the passage either. | answer: 'Ruth binding herself to Naomi, her people and her God until death'; ref: "Ruth 1:1-17" if the distractors should be checkable |
| line-to-david-quiz/q1 | Ruth 4:17 | unsupported | Great-grandmother needs Ruth to be Obed's mother (4:13); 4:17 says only 'a son has been born to Naomi'. | ref: "Ruth 4:13-17" |
| line-to-david-quiz/q3 | Matt 1:5 | ambiguous | 'Appears in Jesus's family tree' is not in Matt 1:5 (the genealogy is introduced in 1:1). | ref: "Matt 1:1-5", or drop 'so she appears in Jesus's family tree' from the answer |
| night-at-the-threshing-floor-quiz/q2 | Ruth 3:9 | ambiguous | 'Cover her with his protection' is an interpretation; 3:9 gives only the request and its reason, and many readers take it as a marriage request. | prompt: 'What reason did Ruth give when she asked Boaz to spread the corner of his garment over her?'; answer: 'He was a kinsman-redeemer' |
| ruth-review/q2 | Lev 19:9-10 | ambiguous | Lev 19:9-10 names neither Ruth nor Boaz; the explanation cites Ruth 2:3, which is not in the ref. | ref: "Lev 19:9-10; Ruth 2:2-3" |
| ruth-review/q5 | Ruth 2:8-12 | ambiguous | The answer says Boaz 'fed her' and the explanation 'gave her food'; the meal is 2:14 and the ref stops at 2:12 (only water, 2:9). | ref: "Ruth 2:8-14" |
| where-you-go-quiz/q5 | Deut 23:3 | ambiguous | 'Moab had a hard history with Israel' is not in Deut 23:3 (the reason is 23:4), and Ruth's welcome and line to David are not in the passage. | ref: "Deut 23:3-4; Ruth 4:17"; or shorten the answer to 'Deuteronomy barred Moabites from the assembly of the LORD' |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| ruth-chapter-2/q2 | Ruth 2:14 | supported | Explanation's 'which she took home to Naomi' is 2:18, outside the ref. | drop the clause, or ref: "Ruth 2:14-18" |
| ruth-chapter-4/q1 | Ruth 4:3-4 | supported | Explanation's 'must also take Ruth' is 4:5, outside the ref. | ref: "Ruth 4:3-5" |
| ruth-chapter-4/q2 | Ruth 4:11 | supported | Explanation's 'Tamar comes next' is 4:12, outside the ref. | ref: "Ruth 4:11-12" |
| ruth-chapter-4/q3 | Ruth 4:21 | supported | Explanation lists the line from Perez (4:18-20), outside the ref. | ref: "Ruth 4:18-21" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 30 questions, 0 not covered, 1 partly covered, 1 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| call-me-mara-quiz/q2 | partly | no | Page 2 gives Naomi's words 'left full and come back empty' but never says what she meant. The loss of her husband and two sons is only on page 1, so the reader has to link the two pages themselves. | add a sentence to page 2: 'She had left Bethlehem with a husband and two sons and come back without them.' (or change the question to page: 1) |
