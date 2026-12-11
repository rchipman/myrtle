# Joshua quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

136 questions: 14 need a fix, 0 small (explanation reaches past the ref), 122 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| joshua-chapter-12/q3 | Josh 12:9 | ambiguous | 12:9 shows Jericho before Ai, but nothing printed shows it is the first entry of the list; the list's opening is 12:7-8. | ref: "Josh 12:7-9" |
| joshua-chapter-22/q3 | Josh 22:27 | ambiguous | 22:27 says 'Rather, let it be a witness' but also mentions burnt offerings; the 'not for burnt offerings' contrast is 22:26, so choice 1 looks defensible from the printed verse. | ref: "Josh 22:26-27" |
| achans-sin-quiz/q2 | Josh 7:14 | ambiguous | 7:14 gives only the instruction for the LORD's selection; it does not say 'by lot' or that Achan was the one taken (7:16-18). | ref: "Josh 7:14-18"; or reword choice to 'The LORD selected tribe, clan, family, then man' |
| achans-sin-quiz/q4 | Josh 7:25-26 | ambiguous | 7:25-26 repeat 'trouble' and then name the Valley of Achor, but never state what the name Achor means. | Reword prompt: 'What did Joshua say the LORD would bring on Achan that day?' (answer: Trouble), and drop 'Achor, trouble' from the explanation |
| ambush-at-ai-quiz/q2 | Josh 8:28 | unsupported | 8:28 says Joshua made Ai a permanent heap of ruins; it says nothing about what the name Ai means. | Reword prompt: 'What did Joshua make of Ai?' with answer 'A permanent heap of ruins'; drop the name meaning from the explanation |
| devoted-to-destruction-quiz/q1 | Josh 6:17 | unsupported | 6:17 is the English 'devoted to the LORD for destruction'; the Hebrew word herem is not in the passage. | Reword prompt: 'What was to happen to Jericho and everything in it?' (answer: devoted to the LORD for destruction), or drop the question |
| devoted-to-destruction-quiz/q3 | Josh 6:21 | unsupported | 6:21 says nothing about Mesha, Moab or the Mesha Stele; this is outside knowledge. | Replace with a passage question, e.g. 'What did Israel devote to destruction in Jericho?' (man and woman, young and old, oxen, sheep and donkeys, 6:21) |
| devoted-to-destruction-quiz/q4 | Josh 11:19-20 | unsupported | 11:19-20 do not mention Maimonides or any offer to flee or make peace; the answer is outside the passage. | Replace with a passage question, e.g. 'Which city made peace with Israel?' (the Hivites of Gibeon, 11:19) |
| hazor-burned-quiz/q4 | Josh 11:10-11 | unsupported | 11:10-11 say Joshua burned Hazor but say nothing of Amnon Ben-Tor, a palace or a 13th-century date. | Replace with a passage question, e.g. 'Why did Joshua single out Hazor?' (it was formerly the head of all these kingdoms, 11:10) |
| stones-from-the-jordan-quiz/q3 | Josh 4:6-7 | ambiguous | 4:6-7 call the stones a sign among you and a memorial to the Israelites forever; 'mainly for future children' is an inference the passage does not state. | Reword prompt: 'Whose question would the stones answer?' or 'What would the stones be to the Israelites?' (a memorial forever, 4:7) |
| strong-and-courageous-quiz/q4 | Josh 1:12-13 | ambiguous | 1:12-13 name the three tribes and a promise of 'this land', but say nothing about it being east of the Jordan (1:14-15). | ref: "Josh 1:12-15" |
| the-altar-of-witness-quiz/q3 | Josh 22:28 | ambiguous | 22:28 says 'a witness between us and you'; the choice's 'that they belonged to the LORD' is not in 22:28 (it reflects 22:27). | ref: "Josh 22:27-28"; or choice: 'A witness between them and the other tribes' |
| the-gibeonite-ruse-quiz/q1 | Josh 9:5 | ambiguous | 9:5 has the dry, moldy bread, but the cracked wineskins in the marked choice and explanation are 9:4. | ref: "Josh 9:4-5" |
| the-walls-of-jericho-quiz/q3 | Josh 6:20 | unsupported | 6:20 describes the wall collapsing; Kathleen Kenyon and any dating are not in the passage. | Replace with a passage question, e.g. 'What happened when the people gave a great shout?' (the wall collapsed, 6:20) |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 64 questions, 0 not covered, 0 partly covered, 1 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| not-one-promise-failed-quiz/q2 | yes | no | Page 1 says refugees are safe until a fair trial but never says when they may go home. The answer (after the death of the high priest) is on page 4: 'A refugee could go home once the high priest died (Josh 20:6).' | page: 4 |
