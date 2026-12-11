# 1 Samuel quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

161 questions: 5 need a fix, 1 small (explanation reaches past the ref), 155 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| 1-samuel-chapter-20/q3 | 1Sam 20:19 | ambiguous | 20:19 is only Jonathan's instruction to remain beside the stone Ezel; the printed verse does not say David hid there. | prompt: "Beside which stone did Jonathan tell David to wait?" |
| 1-samuel-chapter-23/q1 | 1Sam 23:2 | ambiguous | 23:2 has only the LORD's command to 'save Keilah'; that David actually saved it is not in the printed verse. | ref: "1Sam 23:2-5" |
| 1-samuel-chapter-23/q3 | 1Sam 23:27 | ambiguous | 23:27 gives only the messenger's report; that Saul broke off the chase (and that this was in the wilderness of Maon) is not in the printed verse. | ref: "1Sam 23:26-28" |
| 1-samuel-chapter-26/q2 | 1Sam 26:14 | ambiguous | 26:14 shows David calling out to Abner, but the rebuke for not guarding the king is not in the printed verse. | ref: "1Sam 26:14-16" |
| 1-samuel-chapter-30/q1 | 1Sam 30:13 | ambiguous | 30:13 only identifies the man as an Egyptian slave of an Amalekite; that he guided David to the raiders is not in the verse. Explanation says 'young Egyptian'; the verse says 'an Egyptian'. | ref: "1Sam 30:13-15"; explanation: "I am an Egyptian, the slave of an Amalekite." |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| 1-samuel-chapter-30/q2 | 1Sam 30:10 | supported | The printed 30:10 does not name the brook; the explanation's 'brook of Besor' comes from outside the printed text. | ref: "1Sam 30:9-10" |
