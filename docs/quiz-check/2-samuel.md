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

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 60 questions, 0 not covered, 0 partly covered, 42 with a page that doesn't point to the answer, 18 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| a-seat-at-the-kings-table-quiz/q2 | yes | no | The answer is on page 2, not 1. The fall when the nurse fled is told on page 2. | page: 2 |
| a-seat-at-the-kings-table-quiz/q3 | yes | no | The answer is on page 3, not 2. Giving back Saul's land is on page 3 (and in the 2Sam 9:7 quote). | page: 3 |
| a-seat-at-the-kings-table-quiz/q4 | yes | no | The answer is on page 3, not 2. Eating at the king's table is on page 3. | page: 3 |
| absaloms-revolt-quiz/q2 | yes | no | The answer is on page 2, not 1. Weeping, barefoot, head covered is on page 2. | page: 2 |
| absaloms-revolt-quiz/q3 | yes | no | The answer is on page 2, not 1. David sending the ark back is on page 2. | page: 2 |
| absaloms-revolt-quiz/q4 | yes | no | The answer is on page 3, not 2. Hushai's advice winning out is on page 3. | page: 3 |
| city-of-david-quiz/q2 | yes | no | The answer is on page 2, not 1. Naming it the City of David is on page 2. | page: 2 |
| city-of-david-quiz/q3 | yes | no | The answer is on page 3, not 2. Hiram king of Tyre is on page 3. | page: 3 |
| city-of-david-quiz/q4 | yes | no | The answer is on page 3, not 2. The LORD God of Hosts being with him is on page 3. | page: 3 |
| david-and-bathsheba-quiz/q2 | yes | no | The answer is on page 2, not 1. Uriah's refusal (ark and army in tents) is on page 2. | page: 2 |
| david-and-bathsheba-quiz/q3 | yes | no | The answer is on page 3, not 2. The letter to Joab is on page 3. | page: 3 |
| david-and-bathsheba-quiz/q4 | yes | no | The answer is on page 3, not 2. 'Evil in the sight of the LORD' is on page 3. | page: 3 |
| how-the-mighty-have-fallen-quiz/q2 | yes | no | The answer is on page 2, not 1. The threefold 'How the mighty have fallen' is on page 2. | page: 2 |
| how-the-mighty-have-fallen-quiz/q3 | yes | no | The answer is on page 2, not 1. Eagles and lions are on page 2. | page: 2 |
| how-the-mighty-have-fallen-quiz/q4 | yes | no | The answer is on page 3, not 2. 'My brother' is on page 3. | page: 3 |
| king-in-hebron-quiz/q2 | yes | no | The answer is on page 2, not 1. Ish-bosheth made king by Abner is on page 2. | page: 2 |
| king-in-hebron-quiz/q3 | yes | no | The answer is on page 3, not 2. 'Shepherd his people' is on page 3. | page: 3 |
| king-in-hebron-quiz/q4 | yes | no | The answer is on page 3, not 2. Reigning forty years is on page 3. | page: 3 |
| o-my-son-absalom-quiz/q2 | yes | no | The answer is on page 2, not 1. The head caught in the oak is on page 2. | page: 2 |
| o-my-son-absalom-quiz/q3 | yes | no | The answer is on page 2, not 1. Joab and his armor-bearers killing him is on page 2. | page: 2 |
| o-my-son-absalom-quiz/q4 | yes | no | The answer is on page 3, not 2. The cry 'If only I had died instead of you' is only in the 2Sam 18:33 quote; page 3 (weeping in the room over the gate) is the page that tells this moment, not page 2. | page: 3 |
| rizpah-keeps-watch-quiz/q2 | yes | no | The answer is on page 2, not 1. Sparing Mephibosheth for his oath is on page 2. | page: 2 |
| rizpah-keeps-watch-quiz/q3 | yes | no | The answer is on page 3, not 2. Rizpah guarding the bodies is on page 3. | page: 3 |
| rizpah-keeps-watch-quiz/q4 | yes | no | The answer is on page 3, not 2. David gathering and burying the bones is on page 3. | page: 3 |
| the-ark-comes-home-quiz/q2 | yes | no | The answer is on page 2, not 1. Uzzah's death is on page 2. | page: 2 |
| the-ark-comes-home-quiz/q3 | yes | no | The answer is on page 2, not 1. The house of Obed-edom is on page 2. | page: 2 |
| the-ark-comes-home-quiz/q4 | yes | no | The answer is on page 3, not 2. Michal despising him is on page 3. | page: 3 |
| the-lord-is-my-rock-quiz/q3 | yes | no | The answer is on page 2, not 1. 'Because he delighted in me' is on page 2. | page: 2 |
| the-lord-is-my-rock-quiz/q4 | yes | no | The answer is on page 3, not 2. Loving devotion to David and his descendants forever is on page 3. | page: 3 |
| the-sword-in-davids-house-quiz/q2 | yes | no | The answer is on page 2, not 1. David being furious is on page 2. | page: 2 |
| the-sword-in-davids-house-quiz/q3 | yes | no | The answer is on page 2, not 1. The two-year wait is on page 2. | page: 2 |
| the-sword-in-davids-house-quiz/q4 | yes | no | The answer is on page 3, not 2. The king kissing Absalom is on page 3. | page: 3 |
| the-threshing-floor-quiz/q2 | yes | no | The answer is on page 2, not 1. 'His mercies are great' is on page 2. | page: 2 |
| the-threshing-floor-quiz/q3 | yes | no | The answer is on page 3, not 1. Page 3 says the angel had stopped by Araunah's threshing floor; page 1 is about the census. | page: 3 |
| the-threshing-floor-quiz/q4 | yes | no | The answer is on page 3, not 2. 'Cost me nothing' is on page 3. | page: 3 |
| water-from-bethlehem-quiz/q1 | yes | no | The answer is on page 2, not 1. The longing for water from the well by the gate is on page 2. | page: 2 |
| water-from-bethlehem-quiz/q2 | yes | no | The answer is on page 2, not 1. Pouring it out to the LORD is on page 2. | page: 2 |
| water-from-bethlehem-quiz/q3 | yes | no | The answer is on page 3, not 2. Uriah ending the list is on page 3. | page: 3 |
| water-from-bethlehem-quiz/q4 | yes | no | The answer is on page 3, not 2. Morning light after rain is on page 3. | page: 3 |
| you-are-that-man-quiz/q2 | yes | no | The answer is on page 2, not 1. 'You are that man' is on page 2. | page: 2 |
| you-are-that-man-quiz/q3 | yes | no | The answer is on page 2, not 1. The sword never leaving his house is on page 2. | page: 2 |
| you-are-that-man-quiz/q4 | yes | no | The answer is on page 3, not 2. 'I have sinned against the LORD' is on page 3. | page: 3 |

Covered, but no page set (suggested page, so a wrong answer can send the reader back): a-seat-at-the-kings-table-quiz/q1 (page: 1), absaloms-revolt-quiz/q1 (page: 1), city-of-david-quiz/q1 (page: 1), david-and-bathsheba-quiz/q1 (page: 1), davids-son-quiz/q1 (page: 1), davids-son-quiz/q2 (page: 1), davids-son-quiz/q3 (page: 2), davids-son-quiz/q4 (page: 3), how-the-mighty-have-fallen-quiz/q1 (page: 1), king-in-hebron-quiz/q1 (page: 1), o-my-son-absalom-quiz/q1 (page: 1), rizpah-keeps-watch-quiz/q1 (page: 1), the-ark-comes-home-quiz/q1 (page: 1), the-lord-is-my-rock-quiz/q1 (page: 1), the-lord-is-my-rock-quiz/q2 (page: 1), the-sword-in-davids-house-quiz/q1 (page: 4), the-threshing-floor-quiz/q1 (page: 1), you-are-that-man-quiz/q1 (page: 1)
