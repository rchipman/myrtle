# Numbers quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

168 questions: 15 need a fix, 2 small (explanation reaches past the ref), 151 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| numbers-chapter-9/q1 | Num 9:10-11 | ambiguous | 9:10-11 give the fourteenth day of the second month, but nothing printed says the normal Passover is in the first month, so 'a month later' is not established. | ref: "Num 9:5; 9:10-11" (or change the choice to 'Keep it on the fourteenth day of the second month') |
| numbers-chapter-19/q1 | Num 19:2 | unsupported | 19:2 only says to bring a red heifer; it says nothing about ashes or the water of purification (that is 19:9). | ref: "Num 19:2; 19:9" |
| numbers-chapter-21/q3 | Num 21:33-34 | ambiguous | 21:34 implies Sihon was already defeated but only promises Og's defeat; neither verse says 'east of the Jordan'. | ref: "Num 21:33-35" and drop 'east of the Jordan' from the prompt, or add a ref that places it |
| numbers-chapter-24/q2 | Num 24:5 | ambiguous | 24:5 alone shows neither that this is the third blessing nor that the oracle begins with these words. | prompt: "Which words did Balaam speak over Israel's camp?" (same choices) |
| numbers-chapter-27/q2 | Num 27:12 | ambiguous | 27:12 says only 'see the land that I have given the Israelites'; that Moses would not enter it is in 27:13-14. | ref: "Num 27:12-14" (or choice: 'See the land given to the Israelites') |
| numbers-chapter-27/q3 | Num 27:18 | ambiguous | 27:18 names Joshua for the laying on of hands, but nothing printed says he is to lead after Moses (27:16-17). | ref: "Num 27:16-18" |
| a-shepherd-for-the-people-quiz/q3 | Num 27:23 | ambiguous | 27:23 gives the laying on of hands, but 'before Eleazar and the people' in the marked choice is 27:22. | ref: "Num 27:22-23" |
| a-star-out-of-jacob-quiz/q4 | Num 24:5 | unsupported | 24:5 says nothing about any later prayer; Ma Tovu and synagogue use are outside knowledge. | Replace with a passage-based question (e.g. 'What did Balaam call lovely?' -> 'Jacob's tents'), or move this to a non-scored fact card |
| counted-and-camped-quiz/q2 | Num 1:50 | ambiguous | 1:50 gives the Levites' tabernacle duty but not that they were left out of the count, which is 1:49. | ref: "Num 1:49-50" |
| counted-and-camped-quiz/q4 | Num 1:1 | unsupported | 1:1 does not mention the book's Hebrew title or its meaning; the explanation's claim about the title's origin is not in the passage. | Rewrite to 'Where did the LORD speak to Moses at the start of Numbers?' -> 'In the Wilderness of Sinai', or move the Bemidbar fact to a non-scored note |
| daughters-of-zelophehad-quiz/q2 | Num 27:4 | ambiguous | 27:4 says their father had no sons, but that he died is in 27:3. | ref: "Num 27:3-4" |
| the-bronze-snake-quiz/q3 | 2Kgs 18:4 | unsupported | 2Kgs 18:4 says only 'He' demolished the bronze snake; Hezekiah is not named in the printed verse. | ref: "2Kgs 18:1; 18:4" |
| the-lord-bless-you-quiz/q4 | Num 6:24-26 | unsupported | 6:24-26 is the blessing itself; the 1979 find, Ketef Hinnom and the date are all outside the passage. | Replace with a passage-based question (e.g. 'What does the blessing ask the LORD to make shine on you?' -> 'His face'), or move the find to a non-scored fact card |
| twelve-spies-quiz/q1 | Num 13:2 | ambiguous | 13:2 says one leader from each tribe but never gives the number twelve. | choice: 'One leader from each tribe' (or ref "Num 13:2-16" to show the twelve names) |
| twelve-spies-quiz/q4 | Num 14:6 | ambiguous | 14:6 only says Joshua and Caleb tore their clothes; urging the people to go in and 'spoke to the congregation' are 14:7-9. | ref: "Num 14:6-9" |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| a-shepherd-for-the-people-quiz/q1 | Num 27:17 | supported | 27:17 supports a leader so they are not sheep without a shepherd, but 'Moses asked for a man' (and that he asked at all) is 27:15-16, outside the ref. | ref: "Num 27:15-17" |
| forty-years-quiz/q2 | Num 14:18 | supported | 14:18 gives the words, but that Moses was praying and repeating God's words is 14:13-17, outside the ref. | ref: "Num 14:17-18" |
