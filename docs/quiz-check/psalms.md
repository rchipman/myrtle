# Psalms quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

519 questions: 36 need a fix, 4 small (explanation reaches past the ref), 479 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| psalms-chapter-11/q2 | Ps 11:3 | ambiguous | 11:3 quotes the question; the psalmist does not answer it in the printed verse, so 'answer' misdescribes the passage. | Rewrite prompt: 'What question is quoted in 11:3?' or 'What do they ask about the foundations?' |
| psalms-chapter-12/q2 | Ps 12:6 | ambiguous | 12:6 says silver refined in a furnace and gold purified sevenfold; the marked choice attaches 'seven times' to silver. | Choice: 'Flawless, like silver refined in a furnace' |
| psalms-chapter-19/q2 | Ps 19:5 | ambiguous | 19:5 has no subject; the sun is named only in 19:4, outside the ref. | ref: "Ps 19:4-5" |
| psalms-chapter-24/q2 | Ps 24:4 | ambiguous | The question 'who may ascend the hill of the LORD' is 24:3; 24:4 alone only describes a person and never mentions ascending. | ref: "Ps 24:3-4" |
| psalms-chapter-31/q1 | Ps 31:5 | ambiguous | 31:5 contains the words, but nothing in the passage says Jesus prayed them on the cross; distractors are other cross sayings not in the passage. | Rewrite prompt: 'What does the psalmist commit into God's hands?' or add a Gospel ref, e.g. "Ps 31:5; Luke 23:46" |
| psalms-chapter-38/q2 | Ps 38:4 | ambiguous | BSB 38:4 says iniquities have 'overwhelmed' him; 'gone over his head' is not in the text and fits the distractor 'The waters' as an idiom. | Rewrite prompt: 'What has overwhelmed the psalmist?' |
| psalms-chapter-41/q3 | Ps 41:13 | ambiguous | 'Book One' is not in 41:13, and the verse ends 'Amen and Amen', so choice 'Amen' is also defensible. | Rewrite prompt: 'What blessing closes Psalm 41?' and replace distractor 'Amen' with e.g. 'Hallelujah' |
| psalms-chapter-43/q3 | Ps 43:5 | ambiguous | Only 43:5 is printed; nothing shows the question also appears in Psalm 42. | ref: "Ps 42:5; 43:5" |
| psalms-chapter-49/q2 | Ps 49:12 | ambiguous | Prompt is garbled ('Who does man in his pomp not endure like?') and 'pomp' is not in 49:12; choices answer a different question. | Rewrite prompt: 'What is a man who cannot endure despite his wealth like?' |
| psalms-chapter-55/q2 | Ps 55:13 | ambiguous | 55:13 names a companion and close friend but says nothing of betrayal; the context is 55:12. | ref: "Ps 55:12-13" or prompt: 'Who does the psalmist say it is?' |
| psalms-chapter-80/q1 | Ps 80:3 | ambiguous | Only 80:3 is printed, so the passage cannot show the line repeats through the psalm. | ref: "Ps 80:3; 80:7; 80:19" |
| psalms-chapter-102/q3 | Ps 102:26 | unsupported | 102:26 says only 'they will perish...wear out like a garment'; the heavens and earth are named in 102:25, outside the ref. | ref: "Ps 102:25-26" |
| psalms-chapter-117/q3 | Ps 117:1 | unsupported | Only 117:1 is printed; the passage gives neither the verse count nor that it is the shortest psalm. | ref: "Ps 117:1-2" and drop 'shortest psalm' from the choice, e.g. 'Two verses' |
| psalms-chapter-124/q1 | Ps 124:3 | ambiguous | 124:3 gives the result, but the condition 'if the LORD had not been on our side' is in 124:1-2, outside the ref. | ref: "Ps 124:1-3" |
| psalms-chapter-132/q1 | Ps 132:3 | ambiguous | 132:3 has the words but not the vow framing or 'until he found a place for the LORD' (132:2, 132:4-5). | ref: "Ps 132:2-5" |
| psalms-chapter-135/q2 | Ps 135:11 | ambiguous | 135:11 only lists Sihon and Og; that God struck them down is 135:10. | ref: "Ps 135:10-11" |
| psalms-chapter-136/q1 | Ps 136:1 | ambiguous | Only 136:1 is printed, so the passage cannot show the refrain ends every verse. | ref: "Ps 136:1-3" or prompt: 'What refrain follows the call to give thanks in 136:1?' |
| a-lamp-to-my-feet-quiz/q1 | Ps 119:1 | unsupported | 119:1 says nothing about the psalm's length; 176 verses and 22 stanzas are outside knowledge. | ref: "Ps 119:1; 119:176" and drop the stanza claim, or retire the question |
| a-lamp-to-my-feet-quiz/q2 | Ps 119:1 | unsupported | The acrostic pattern is not visible in 119:1 (BSB text shows no letters). | Retire, or base on a verse/heading that shows it; otherwise rewrite to a fact in 119:1 |
| a-psalm-of-david-quiz/q3 | Ps 3:2 | unsupported | 3:2 only shows 'Selah'; its meaning and the count of 39 psalms are not in the passage. | Retire, or rewrite to 'What word ends 3:2?' with 'Selah' as the answer |
| a-psalm-of-david-quiz/q4 | Ps 23:1 | unsupported | 23:1 says nothing about Greek or Latin numbering or Psalms 9 and 10. | Retire, or ask about 23:1 itself |
| by-the-rivers-of-babylon-quiz/q4 | Acts 1:20 | unsupported | Acts 1:20 names neither Peter, Judas nor Psalm 109; those are in Acts 1:15-17. | ref: "Acts 1:15-17; 1:20" |
| five-books-of-praise-quiz/q1 | Ps 41:13 | unsupported | Only 41:13 is printed; the endings of the other three books are not shown. | ref: "Ps 41:13; 72:18-19; 89:52; 106:48" |
| five-books-of-praise-quiz/q2 | Ps 41:13 | unsupported | 41:13 says nothing about the Psalms being five books or the link to Moses. | Retire, or rewrite to what 41:13 says |
| how-long-o-lord-quiz/q1 | Ps 13:1 | unsupported | Only 13:1 is printed and it has 'How long' twice; the four times need 13:2. Explanation quotes two but claims four. | ref: "Ps 13:1-2" |
| how-long-o-lord-quiz/q2 | Ps 13:1 | unsupported | 13:1 cannot show which kind of psalm is most common. | Retire, or rewrite to 'What does the psalmist ask in 13:1?' |
| let-everything-that-has-breath-quiz/q1 | Ps 146:1 | ambiguous | 146:1 sets 'Hallelujah!' beside 'Praise the LORD' but does not define the word. | Rewrite prompt: 'What does the psalmist tell his soul to do in 146:1?' or retire |
| let-everything-that-has-breath-quiz/q2 | Ps 150:3 | ambiguous | Only 150:3 (horn, harp, lyre) is printed, so 'Flute' is also not named in the passage; explanation lists instruments from 150:4-5. | ref: "Ps 150:3-5" |
| let-everything-that-has-breath-quiz/q4 | Ps 1:1 | unsupported | 1:1 says nothing about the shape of the whole book. | Retire, or ref "Ps 1:1; 150:6" with a question the verses answer |
| songs-of-ascents-quiz/q1 | Ps 120:1 | unsupported | 120:1 shows one heading; the count of fifteen (Psalms 120-134) is not in the passage. | Retire, or ref "Ps 120:1; 134:1" and ask what the heading calls the psalm |
| the-lord-is-my-shepherd-quiz/q4 | Matt 4:6 | unsupported | Matt 4:6 says only 'he said'; the devil, the temple and Psalm 91 are not named in the verse (devil is 4:5). | ref: "Matt 4:5-6" |
| the-stone-the-builders-rejected-quiz/q1 | Ps 114:1 | unsupported | 114:1 says nothing about the Hallel or its name. | Retire, or ask 'What did Israel depart from?' |
| the-stone-the-builders-rejected-quiz/q3 | Ps 118:26 | unsupported | 118:26 has the words but nothing about crowds or Jesus entering Jerusalem. | ref: "Ps 118:26; Matt 21:9" |
| the-stone-the-builders-rejected-quiz/q4 | Matt 22:43-44 | unsupported | Matt 22:43-44 quotes a psalm but cannot show which OT book is quoted most. | Retire, or ask what Jesus quotes in 22:44 |
| until-i-entered-the-sanctuary-quiz/q1 | Ps 73:3 | ambiguous | 73:3 gives the envy, but 'almost stumble' is 73:2 and Asaph is named in the 73:1 heading. | ref: "Ps 73:1-3" |
| until-i-entered-the-sanctuary-quiz/q4 | Acts 2:27 | unsupported | Acts 2:27 names neither Peter, Psalm 16 nor Pentecost. | ref: "Acts 2:14; 2:25-27" |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| a-psalm-of-david-quiz/q2 | Ps 72:20 | supported | Answer is 72:20, but the explanation's 'closes Book Two' is not in the printed verse. | Explanation: 'Thus conclude the prayers of David son of Jesse.' |
| forsaken-and-pierced-quiz/q1 | Ps 22:1 | supported | Answer is in 22:1, but the explanation's claim that Jesus cried these words on the cross is not in the passage. | ref: "Ps 22:1; Matt 27:46" |
| the-gateway-quiz/q4 | Ps 2:12 | supported | Answer is in 2:12, but the explanation's link to how Psalm 1 began is from 1:1, outside the ref. | ref: "Ps 1:1; 2:12" |
| the-heavens-declare-quiz/q1 | Ps 8:4 | supported | Answer is in 8:4, but the prompt and explanation's 'after looking at the stars/heavens' is 8:3. | ref: "Ps 8:3-4" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 68 questions, 2 not covered, 1 partly covered, 6 with a page that doesn't point to the answer, 8 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| a-lamp-to-my-feet-quiz/q4 | yes | no | The answer (hidden in his heart) appears only in the Ps 119:11 quote; no page, including page 2, says it. | add a sentence to page 2: 'He has hidden God's word in his heart so that he might not sin.' |
| a-psalm-of-david-quiz/q2 | yes | no | The ending of Psalm 72 is given on page 3, not page 2. | page: 3 |
| by-the-rivers-of-babylon-quiz/q1 | no | no | Page 1 says the captives hang up their harps but never says where; willows are not mentioned anywhere in the idea or its quotes. | add to page 1: 'The captives hang their harps on the willows instead', or replace the question with one about why they would not sing. |
| by-the-rivers-of-babylon-quiz/q4 | yes | no | Peter quoting Psalm 109:8 about Judas is on page 5, not page 3. | page: 5 |
| how-long-o-lord-quiz/q3 | partly | yes | Page 2 says laments end in trust and quotes Ps 13:5, but the idea never gives Psalm 13's last line, I will sing to the LORD; the reader can only guess by elimination. | add to page 2: 'Psalm 13 ends, I will sing to the LORD, for He has been good to me.', or ask what Psalm 13 says the psalmist has trusted in (His loving devotion). |
| songs-of-ascents-quiz/q3 | no | no | The idea never mentions Ps 121:4 or that the Protector of Israel neither slumbers nor sleeps. | add to page 2: 'The Protector of Israel, it says, will neither slumber nor sleep.', or replace the question with one about where the psalmist lifts up his eyes (to the hills). |
| the-gateway-quiz/q4 | yes | no | The ending of Psalm 2 (Blessed are all who take refuge in Him) is on page 2, not page 3. | page: 2 |

Covered, but no page set (suggested page, so a wrong answer can send the reader back): forsaken-and-pierced-quiz/q1 (page: 3), forsaken-and-pierced-quiz/q2 (page: 1), forsaken-and-pierced-quiz/q3 (page: 2), forsaken-and-pierced-quiz/q4 (page: 3), priest-and-king-quiz/q1 (page: 1), priest-and-king-quiz/q2 (page: 2), priest-and-king-quiz/q3 (page: 2), priest-and-king-quiz/q4 (page: 3)
