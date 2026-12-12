# Genesis quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

222 questions: 11 need a fix, 4 small (explanation reaches past the ref), 207 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| genesis-chapter-8/q3 | Gen 8:20 | ambiguous | 8:20 says Noah built an altar, but nothing in the printed verse mentions leaving the ark or that this was the first thing he did. | ref: "Gen 8:18-20" (or prompt: 'What does Noah build to the LORD in Genesis 8:20?') |
| genesis-chapter-14/q1 | Gen 14:14 | ambiguous | 14:14 says only that 'his relative had been captured'; Lot is not named in the printed verse, so the marked answer's 'Lot' is not established. | ref: "Gen 14:12-14" |
| genesis-chapter-28/q1 | Gen 28:12 | ambiguous | The printed BSB text of 28:12 says 'ladder', but the marked answer and explanation say 'stairway', while the only choice using the passage's word 'ladder' is a distractor; 'at Bethel' is also not in the verse. | Marked choice: 'A ladder to heaven with angels going up and down'; explanation 'He dreams of a ladder resting on the earth...'; prompt 'What does Jacob see in his dream?' |
| genesis-chapter-38/q1 | Gen 38:6 | unsupported | 38:6 says only that Judah got Tamar as a wife for Er; that she is Er's widow needs 38:7 (Er's death). | ref: "Gen 38:6-7" (or marked choice: 'The wife Judah gets for his son Er') |
| genesis-chapter-43/q1 | Gen 43:9 | unsupported | 43:9 does not name the speaker or Benjamin, so 'Judah' is not established; the explanation's 'Judah tells his father' comes from 43:8. | ref: "Gen 43:8-9" |
| counted-as-righteous-quiz/q4 | Jas 2:23 | unsupported | Only Jas 2:23 is printed; nothing shows that Paul uses Abraham or Genesis 15:6, and the explanation cites Romans 4:3, which is not in the ref. | ref: "Rom 4:3; Jas 2:23" |
| first-promise-quiz/q4 | Gen 3:15 | unsupported | The name 'first gospel' (protevangelium) is church tradition; 3:15 itself says nothing about what the verse is called. | Replace with a passage-based question, e.g. 'In Genesis 3:15, what does God put between the serpent and the woman?' (marked: 'Enmity') |
| flood-and-covenant-quiz/q1 | Gen 6:5-7 | ambiguous | 6:5-7 supports great wickedness, but the marked answer's 'earth was full of violence' is 6:11-13, which the explanation itself cites but the ref does not include. | ref: "Gen 6:5-7; 6:11-13" (or drop 'and the earth was full of violence' from the choice) |
| genesis-review/q1 | Gen 1:31 | ambiguous | 1:31 supports 'a good world', but 'made people in his own image' is 1:27, which the explanation cites but the ref omits. | ref: "Gen 1:27; 1:31" |
| laughter-in-the-tent-quiz/q1 | Gen 18:12 | ambiguous | 18:12 shows Sarah laughing at 'this pleasure' in old age but never says she heard she would have a son (18:10); the explanation cites 18:11-12. | ref: "Gen 18:10-12" |
| leave-your-country-quiz/q4 | Gen 12:3 | ambiguous | 12:3 shows all families blessed through Abram, but the claim that the story 'moves from all nations to one family' needs the earlier nations narrative, which is not printed. | ref: "Gen 11:8-9; 12:1-3" (or reword prompt: 'According to Genesis 12:3, how far does the blessing through Abram reach?') |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| genesis-chapter-5/q2 | Gen 5:27 | supported | 5:27 gives 969 years, but the explanation's 'the longest age given in Genesis' is a comparison the printed verse does not make. | Explanation: 'Methuselah lives 969 years in all, and then he dies.' |
| genesis-chapter-24/q1 | Gen 24:4 | supported | 24:4 supports 'my country and my kindred', but the explanation's 'makes his servant swear' is in 24:3, outside the ref. | ref: "Gen 24:3-4" |
| genesis-chapter-36/q2 | Gen 36:7 | supported | 36:7 gives the reason ('their possessions were too great') but names neither Esau nor Jacob; the explanation's 'so Esau moves away' is in 36:6. | ref: "Gen 36:6-7" |
| first-promise-quiz/q3 | Gen 3:21 | supported | 3:21 supports garments of skin, but leaving Eden ('on the way out', and the prompt's 'before they leave Eden') is in 3:23-24, outside the ref. | ref: "Gen 3:21-23" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 64 questions, 0 not covered, 2 partly covered, 0 with a page that doesn't point to the answer, 64 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| garden-and-the-choice-quiz/q4 | partly | none set | The question has no page. Page 3 only says the passage names 'hard work, pain and death' and the quote mentions working the ground; the idea never says the ground is cursed because of the man. | page: 3, and add to page 3: 'God tells the man that the ground is cursed because of him and that he will eat from it through hard toil.' |
| good-world-quiz/q3 | partly | none set | The question has no page. Page 1 says the six days of work are 'followed by a day of rest', but the idea never says God blessed the seventh day. | page: 1, and add to page 1: 'On the seventh day God rests from his work and blesses that day.' |

Covered, but no page set (suggested page, so a wrong answer can send the reader back): babel-quiz/q1 (page: 2), babel-quiz/q2 (page: 2), babel-quiz/q3 (page: 2), binding-of-isaac-quiz/q1 (page: 1), binding-of-isaac-quiz/q2 (page: 2), binding-of-isaac-quiz/q3 (page: 2), binding-of-isaac-quiz/q4 (page: 3), birthright-and-blessing-quiz/q1 (page: 1), birthright-and-blessing-quiz/q2 (page: 2), birthright-and-blessing-quiz/q3 (page: 2), birthright-and-blessing-quiz/q4 (page: 2), coat-and-the-pit-quiz/q1 (page: 1), coat-and-the-pit-quiz/q2 (page: 2), coat-and-the-pit-quiz/q3 (page: 2), counted-as-righteous-quiz/q1 (page: 1), counted-as-righteous-quiz/q2 (page: 2), counted-as-righteous-quiz/q3 (page: 3), counted-as-righteous-quiz/q4 (page: 4), first-promise-quiz/q1 (page: 1), first-promise-quiz/q2 (page: 2), first-promise-quiz/q3 (page: 2), first-promise-quiz/q4 (page: 3), flood-and-covenant-quiz/q1 (page: 1), flood-and-covenant-quiz/q2 (page: 3), flood-and-covenant-quiz/q3 (page: 3), flood-and-covenant-quiz/q4 (page: 2), garden-and-the-choice-quiz/q1 (page: 1), garden-and-the-choice-quiz/q2 (page: 2), garden-and-the-choice-quiz/q3 (page: 3), good-world-quiz/q1 (page: 1), good-world-quiz/q2 (page: 2), good-world-quiz/q4 (page: 1), jacobs-ladder-quiz/q1 (page: 1), jacobs-ladder-quiz/q2 (page: 1), jacobs-ladder-quiz/q3 (page: 2), jacobs-ladder-quiz/q4 (page: 3), judah-steps-forward-quiz/q1 (page: 2), judah-steps-forward-quiz/q2 (page: 2), judah-steps-forward-quiz/q3 (page: 3), laban-leah-rachel-quiz/q1 (page: 1), laban-leah-rachel-quiz/q2 (page: 2), laban-leah-rachel-quiz/q3 (page: 3), laban-leah-rachel-quiz/q4 (page: 4), laughter-in-the-tent-quiz/q1 (page: 2), laughter-in-the-tent-quiz/q2 (page: 2), laughter-in-the-tent-quiz/q3 (page: 1), laughter-in-the-tent-quiz/q4 (page: 3), leave-your-country-quiz/q1 (page: 1), leave-your-country-quiz/q2 (page: 2), leave-your-country-quiz/q3 (page: 2), leave-your-country-quiz/q4 (page: 3), meant-for-good-quiz/q1 (page: 2), meant-for-good-quiz/q2 (page: 1), meant-for-good-quiz/q3 (page: 3), meant-for-good-quiz/q4 (page: 3), prison-to-palace-quiz/q1 (page: 1), prison-to-palace-quiz/q2 (page: 1), prison-to-palace-quiz/q3 (page: 3), prison-to-palace-quiz/q4 (page: 3), wrestling-at-the-jabbok-quiz/q1 (page: 2), wrestling-at-the-jabbok-quiz/q2 (page: 2), wrestling-at-the-jabbok-quiz/q3 (page: 3)
