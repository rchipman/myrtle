# Abraham deep dive quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

20 questions: 4 need a fix, 7 small (explanation reaches past the ref), 9 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| the-road/road-ur-today | Gen 11:31 | unsupported | Gen 11:31 names Ur of the Chaldeans but says nothing about where its ruins are today; Iraq, Tell el-Muqayyar and Turkey come only from the idea text. The answer itself is correct (general knowledge). | ref: NONE (judge as a fact question against the idea text), or keep 11:31 only as background and make the question about where the family set out from |
| history/history-evidence | Gen 11:27 | unsupported | Gen 11:27 is a genealogy and says nothing about inscriptions. The marked answer is correct as a fact (no ancient inscription names Abraham; idea page 1), so only the ref is wrong. | ref: NONE |
| history/history-chaldeans | Gen 11:31 | unsupported | Gen 11:31 contains the phrase 'Ur of the Chaldeans' but not when the Chaldeans appear in the region; that is a historical claim (idea page 3). As a fact question the marked answer is correct and no distractor is defensible. | ref: NONE (the phrase can stay quoted in the prompt) |
| through-time/time-herod | Gen 23:19 | unsupported | Gen 23:19 tells of Sarah's burial at Machpelah and says nothing about Herod or the enclosure. As a fact question the answer (Herod the Great) is correct per the timeline and general knowledge. | ref: NONE |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| the-call/call-age | Gen 12:4 | supported | 12:4 gives seventy-five; the explanation's 'He was a hundred when Isaac was born' is Gen 21:5, outside the ref. | ref: "Gen 12:4; 21:5" (or drop the Isaac sentence) |
| covenant/covenant-credited | Gen 15:6 | supported | 15:6 supports the answer; 'Paul quotes this line in Romans 4' is outside the ref. | ref: "Gen 15:6; Rom 4:3" (or drop the Romans sentence) |
| covenant/covenant-name | Gen 17:5 | supported | 17:5 gives 'father of many nations'; the explanation's ''He laughs' is the meaning of Isaac' is not in the printed verse (the scholarly 'father is exalted' aside is framed as opinion and is fine). | drop the 'He laughs' sentence, or ref: "Gen 17:5; 21:6" |
| two-sons/sons-ishmael | Gen 16:15 | supported | 16:15 names Hagar; 'Sarai's Egyptian servant' (16:1) and 'when Abram was eighty-six' (16:16) are outside the ref, though the explanation cites 16:15-16. | ref: "Gen 16:1; 16:15-16" |
| hebron/hebron-cave | Gen 23:19 | supported | 23:19 supports burial in the cave of Machpelah; the explanation's 'He bought the cave' is the purchase in 23:16-18, outside the ref. | ref: "Gen 23:16-19" (or change the explanation to 'He buried her in the cave of Machpelah near Mamre') |
| father-of-many/impact-friend | Jas 2:23 | supported | Jas 2:23 supports James; the explanation's quote from Isaiah 41:8 is outside the ref. | ref: "Jas 2:23; Isa 41:8" (or drop the Isaiah sentence) |
| father-of-many/impact-families | Gen 12:3 | supported | 12:3 supports the answer; 'Paul quotes it in Galatians 3:8 as the gospel told in advance' is outside the ref. | ref: "Gen 12:3; Gal 3:8" (or drop the Galatians sentence) |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 20 questions, 0 not covered, 0 partly covered, 0 with a page that doesn't point to the answer, 20 with no page set.

Covered, but no page set (suggested page, so a wrong answer can send the reader back): the-call/call-three-things (), the-call/call-age (), the-road/road-ur-today (), the-road/road-famine (), covenant/covenant-stars (), covenant/covenant-credited (), covenant/covenant-name (), two-sons/sons-ishmael (), two-sons/sons-laugh (), moriah/moriah-provide (), moriah/moriah-temple (), history/history-evidence (), history/history-chaldeans (), through-time/time-nehemiah (), through-time/time-herod (), hebron/hebron-cave (), hebron/hebron-buried (), father-of-many/impact-friend (), father-of-many/impact-father (), father-of-many/impact-families ()
