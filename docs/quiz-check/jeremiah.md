# Jeremiah quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

220 questions: 7 need a fix, 21 small (explanation reaches past the ref), 192 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| jeremiah-chapter-38/q2 | Jer 38:7 | ambiguous | 38:7 says only that Ebed-melech heard Jeremiah was in the cistern; his going to the king and speaking up is 38:8-9. | ref: "Jer 38:7-9" |
| jeremiah-chapter-41/q3 | Jer 41:18 | ambiguous | 41:18 says only 'to escape the Chaldeans'; the stop near Bethlehem and the road to Egypt are in 41:17, and the fear explains the flight to Egypt rather than the stop itself. | ref: "Jer 41:17-18"; prompt: "Why were the people heading for Egypt?" |
| jeremiah-chapter-52/q3 | Jer 52:33 | ambiguous | 52:33 shows only that Jehoiachin changed his prison clothes and dined at the king's table; the release (part of the marked answer) is in 52:31. | ref: "Jer 52:31-33" |
| in-the-cistern-quiz/q2 | Jer 38:7 | ambiguous | 38:7 says only that Ebed-melech heard Jeremiah was in the cistern; his speaking up to the king is 38:8-9. | ref: "Jer 38:7-9" |
| new-covenant-quiz/q3 | Luke 22:20 | ambiguous | Luke 22:20 says 'after supper He took the cup' but names neither Jesus nor a 'Last Supper'; the answer is only partly in the printed text. | ref: "Luke 22:14-20", or choice: "After supper, when he took the cup" |
| new-covenant-quiz/q4 | Heb 8:8-12 | ambiguous | Heb 8:8-12 never names Jeremiah, so the passage alone does not show it quotes Jeremiah's promise, let alone 'in full'. | ref: "Jer 31:31-34; Heb 8:8-12"; prompt: drop "in full" or say "at length" |
| rachel-weeping-quiz/q4 | Matt 2:18 | ambiguous | Matt 2:18 prints the words but does not show they are quoted from Jeremiah; 2:17 says so. | ref: "Jer 31:15; Matt 2:17-18" |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| jeremiah-chapter-6/q1 | Jer 6:14 | supported | Prompt says 'false prophets', but 6:14 only says 'They'; prophets and priests are named in 6:13. | ref: "Jer 6:13-14" |
| jeremiah-chapter-16/q2 | Jer 16:15 | supported | Prompt's 'in place of Egypt' comes from 16:14; 16:15 alone says only 'Instead'. | ref: "Jer 16:14-15" |
| jeremiah-chapter-17/q2 | Jer 17:8 | supported | Prompt's 'the one who trusts in the LORD' is 17:7; 17:8 only says 'He is like a tree'. | ref: "Jer 17:7-8" |
| jeremiah-chapter-20/q1 | Jer 20:2 | supported | Prompt names Pashhur, but 20:2 only says 'he had Jeremiah beaten'; Pashhur is named in 20:1. | ref: "Jer 20:1-2" |
| jeremiah-chapter-22/q3 | Jer 22:19 | supported | Prompt names Jehoiakim, but 22:19 only says 'He'; Jehoiakim is named in 22:18. | ref: "Jer 22:18-19" |
| jeremiah-chapter-25/q3 | Jer 25:3 | supported | Prompt's 'by the fourth year of Jehoiakim' is from 25:1; 25:3 gives only the 23 years from Josiah's 13th year. | ref: "Jer 25:1-3" |
| jeremiah-chapter-26/q2 | Jer 26:18 | supported | Prompt says the elders cited Micah to defend Jeremiah; 26:18 shows only the Micah quote, the elders are in 26:17. | ref: "Jer 26:17-18" |
| jeremiah-chapter-27/q3 | Jer 27:22 | supported | Prompt is about the temple articles left in Jerusalem, but 27:22 only says 'They'; the articles are named in 27:21. | ref: "Jer 27:21-22" |
| jeremiah-chapter-28/q1 | Jer 28:3 | supported | Prompt attributes the words to Hananiah, but 28:3 has no speaker; Hananiah is named in 28:1-2. | ref: "Jer 28:1-3" |
| jeremiah-chapter-33/q3 | Jer 33:20 | supported | Prompt mentions the covenant with David, which is 33:21; 33:20 speaks only of the covenant with day and night. | ref: "Jer 33:20-21" |
| jeremiah-chapter-38/q3 | Jer 38:11 | supported | Prompt's purpose 'so the ropes would not hurt Jeremiah' is from 38:12; 38:11 only says he lowered the rags. | ref: "Jer 38:11-12" |
| jeremiah-chapter-40/q3 | Jer 40:14 | supported | Prompt names Johanan, but 40:14 says only 'said to him'; Johanan is named in 40:13. | ref: "Jer 40:13-14" |
| jeremiah-chapter-41/q2 | Jer 41:12 | supported | Prompt names Johanan, but 41:12 only says 'they'; Johanan is named in 41:11. | ref: "Jer 41:11-12" |
| jeremiah-chapter-43/q2 | Jer 43:6 | supported | 43:6 lists the people with Jeremiah and Baruch but does not say they were taken to Egypt; that is 43:7. | ref: "Jer 43:6-7" |
| jeremiah-chapter-45/q2 | Jer 45:5 | supported | Prompt names Baruch, but 45:5 only says 'as for you'; Baruch is named in 45:1-2. | ref: "Jer 45:2-5" |
| jeremiah-chapter-45/q3 | Jer 45:5 | supported | Prompt names Baruch, but 45:5 only says 'wherever you go'; Baruch is named in 45:1-2. | ref: "Jer 45:2-5" |
| jeremiah-chapter-49/q2 | Jer 49:16 | supported | Prompt names Edom, but 49:16 does not; Edom is named in 49:17. | ref: "Jer 49:16-17" |
| jeremiah-chapter-51/q3 | Jer 51:63 | supported | Prompt names Seraiah, but 51:63 only says 'When you finish'; Seraiah is named in 51:61. | ref: "Jer 51:61-63" |
| jeremiah-chapter-52/q2 | Jer 52:13 | supported | Prompt names Nebuzaradan, but 52:13 only says 'He'; Nebuzaradan is named in 52:12. | ref: "Jer 52:12-13" |
| babylon-will-fall-quiz/q3 | Jer 51:63 | supported | Prompt names Seraiah, but 51:63 only says 'When you finish'; Seraiah is named in 51:61. | ref: "Jer 51:61-63" |
| the-yoke-quiz/q3 | Jer 28:3 | supported | Prompt attributes the words to Hananiah, but 28:3 has no speaker; Hananiah is named in 28:1-2. | ref: "Jer 28:2-3" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 64 questions, 0 not covered, 1 partly covered, 1 with a page that doesn't point to the answer, 4 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| the-confessions-quiz/q3 | partly | no | Page 2 says Pashhur had Jeremiah beaten and put in the stocks, and page 4 says that when Jeremiah came out of the stocks he renamed Pashhur, but the idea never says Pashhur released him; the reader has to infer it. The release scene is on page 4, not page 2. | add to page 4: 'The next day Pashhur released him from the stocks, and Jeremiah gave him a new name, Magor-missabib.'; then page: 4 |

Covered, but no page set (suggested page, so a wrong answer can send the reader back): new-covenant-quiz/q1 (page: 2), new-covenant-quiz/q2 (page: 2), new-covenant-quiz/q3 (page: 3), new-covenant-quiz/q4 (page: 3)
