# Romans quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

123 questions: 3 need a fix, 7 small (explanation reaches past the ref), 113 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| abraham-believed-quiz/q2 | Rom 4:10-11 | ambiguous | 4:11 makes Abraham father only of believers 'who are not circumcised'; the Jewish half of 'Jew and Gentile' is in 4:12, outside the ref. The explanation hedges with 'by extension'. | ref: "Rom 4:10-12" |
| olive-tree-quiz/q2 | Rom 11:17-18 | ambiguous | 11:17-18 says only 'you, a wild olive shoot'; nothing in the printed verses identifies 'you' as Gentiles (that is 11:13), and the explanation's 'Paul speaks to Gentiles' is outside the ref. | ref: "Rom 11:13; 11:17-18" |
| paul-grieves-quiz/q4 | Rom 9:4-5 | ambiguous | 9:4-5 shows Paul listing Israel's gifts as 'theirs' but nothing about writing as one of them; that comes from 'my own flesh and blood' in 9:3, which the explanation cites from outside the ref. | ref: "Rom 9:3-5" |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| romans-chapter-6/q1 | Rom 6:2 | supported | The prompt quotes the question of 6:1, which is not in the printed passage; 6:2 alone gives the answer without the question. | ref: "Rom 6:1-2" |
| romans-chapter-9/q1 | Rom 9:2 | supported | 9:2 states Paul's sorrow but not its cause; the link to 'his own people, Israel' in the prompt is 9:3-4. | ref: "Rom 9:2-4" |
| abraham-believed-quiz/q1 | Rom 4:3 | supported | Explanation's 'quotes Genesis 15:6' is not in 4:3, which says only 'what does the Scripture say?'. | Rewrite explanation: 'Romans 4:3 quotes Scripture: Abraham believed God, and it was credited to him as righteousness.' |
| names-in-rome-quiz/q4 | Rom 16:3-5 | supported | The prompt's 'long list of names' and the explanation's 'many people by name, women and men' go beyond 16:3-5, which names only Prisca, Aquila and Epenetus. | ref: "Rom 16:3-16" |
| not-ashamed-quiz/q3 | Rom 1:17 | supported | 1:17 says only 'just as it is written'; the explanation's 'quoting Habakkuk 2:4' (and the prompt's 'from the prophets') is not in the printed verse. | Drop '(quoting Habakkuk 2:4)' from the explanation and ask 'Which line of Scripture does Paul quote in Romans 1:17?' |
| paul-grieves-quiz/q2 | Rom 9:1-3 | supported | 9:3 supports 'my brothers, my own flesh and blood', but the explanation quotes 'the people of Israel' from 9:4, outside the ref. | ref: "Rom 9:1-4" |
| spirit-and-love-quiz/q2 | Rom 8:1-2 | supported | The prompt and explanation rely on the cry 'What a wretched man I am!' from 7:24, which is outside the ref. | ref: "Rom 7:24; 8:1-2" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 67 questions, 0 not covered, 1 partly covered, 0 with a page that doesn't point to the answer, 67 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| abraham-believed-quiz/q4 | partly | none set | No page is set. Page 3 contrasts faith with a worker's wages, but the idea never says wages are an 'obligation' or that faith is credited as a gift; the 4:4-5 verses are not among the quotes. | page: 3; add to page 3: 'A worker's wages are owed, not a gift, but faith is credited as righteousness.' |

Covered, but no page set (suggested page, so a wrong answer can send the reader back): abraham-believed-quiz/q1 (page: 1), abraham-believed-quiz/q2 (page: 2), abraham-believed-quiz/q3 (page: 3), adam-and-christ-quiz/q1 (page: 1), adam-and-christ-quiz/q2 (page: 2), adam-and-christ-quiz/q3 (page: 2), adam-and-christ-quiz/q4 (page: 3), dead-to-sin-quiz/q1 (page: 1), dead-to-sin-quiz/q2 (page: 2), dead-to-sin-quiz/q3 (page: 2), dead-to-sin-quiz/q4 (page: 3), living-sacrifice-quiz/q1 (page: 1), living-sacrifice-quiz/q2 (page: 2), living-sacrifice-quiz/q3 (page: 3), living-sacrifice-quiz/q4 (page: 3), love-and-authorities-quiz/q1 (page: 1), love-and-authorities-quiz/q2 (page: 2), love-and-authorities-quiz/q3 (page: 3), love-and-authorities-quiz/q4 (page: 3), mercy-and-choice-quiz/q1 (page: 1), mercy-and-choice-quiz/q2 (page: 1), mercy-and-choice-quiz/q3 (page: 2), mercy-and-choice-quiz/q4 (page: 3), mercy-and-choice-quiz/q5 (page: 2), names-in-rome-quiz/q1 (page: 2), names-in-rome-quiz/q2 (page: 3), names-in-rome-quiz/q3 (page: 3), names-in-rome-quiz/q4 (page: 1), no-excuse-quiz/q1 (page: 1), no-excuse-quiz/q2 (page: 2), no-excuse-quiz/q3 (page: 3), no-excuse-quiz/q4 (page: 3), not-ashamed-quiz/q1 (page: 1), not-ashamed-quiz/q2 (page: 2), not-ashamed-quiz/q3 (page: 3), not-ashamed-quiz/q4 (page: 3), olive-tree-quiz/q1 (page: 1), olive-tree-quiz/q2 (page: 2), olive-tree-quiz/q3 (page: 2), olive-tree-quiz/q4 (page: 3), olive-tree-quiz/q5 (page: 2), paul-grieves-quiz/q1 (page: 1), paul-grieves-quiz/q2 (page: 1), paul-grieves-quiz/q3 (page: 2), paul-grieves-quiz/q4 (page: 2), peace-with-god-quiz/q1 (page: 1), peace-with-god-quiz/q2 (page: 2), peace-with-god-quiz/q3 (page: 3), peace-with-god-quiz/q4 (page: 2), righteousness-through-faith-quiz/q1 (page: 1), righteousness-through-faith-quiz/q2 (page: 1), righteousness-through-faith-quiz/q3 (page: 3), righteousness-through-faith-quiz/q4 (page: 3), righteousness-through-faith-quiz/q5 (page: 1), spirit-and-love-quiz/q1 (page: 1), spirit-and-love-quiz/q2 (page: 2), spirit-and-love-quiz/q3 (page: 2), spirit-and-love-quiz/q4 (page: 3), welcome-one-another-quiz/q1 (page: 1), welcome-one-another-quiz/q2 (page: 2), welcome-one-another-quiz/q3 (page: 3), welcome-one-another-quiz/q4 (page: 3), word-is-near-quiz/q1 (page: 1), word-is-near-quiz/q2 (page: 2), word-is-near-quiz/q3 (page: 3), word-is-near-quiz/q4 (page: 1)
