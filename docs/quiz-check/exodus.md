# Exodus quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

173 questions: 8 need a fix, 7 small (explanation reaches past the ref), 158 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| exodus-chapter-9/q3 | Exod 9:20 | ambiguous | 9:20 says some officials brought servants and livestock to shelter but mentions neither the hail nor that they were spared; the warning that those left in the field die is 9:19. | ref: "Exod 9:19-21" |
| exodus-chapter-29/q2 | Exod 29:20 | ambiguous | 29:20 puts blood on right thumbs and right big toes, so 'On their hands and feet' is also loosely true. | Replace choice 3 with 'On their heads and chests'. |
| drawn-from-the-water-quiz/q3 | Exod 2:15 | ambiguous | 2:15 says Pharaoh 'heard about this matter' and sought to kill Moses; the killing of the Egyptian named in the answer and explanation is 2:12. | ref: "Exod 2:11-15" |
| dwelling-among-them-quiz/q2 | Exod 25:16 | unsupported | 25:16 says only 'the Testimony'; nothing printed equates it with the tablets of the law. | ref: "Exod 25:16; 31:18" (31:18 'the two tablets of the Testimony') |
| in-the-wilderness-quiz/q4 | 2Kgs 18:4 | unsupported | 2Kgs 18:4 says only 'He'; Hezekiah is not named in the printed verse. | ref: "2Kgs 18:1-4" |
| let-my-people-go-quiz/q3 | Exod 7:20 | ambiguous | 7:20 describes the Nile turning to blood but nothing in it says this was the first plague, so the ordinal the question turns on is not in the passage. | Reword prompt: 'What happens when Aaron strikes the Nile with his staff?' |
| passover-lamb-quiz/q4 | 1Cor 5:7 | unsupported | 1Cor 5:7 does not name its author; Paul and the Corinthian church are not in the printed verse. | ref: "1Cor 1:1-2; 5:7" |
| ten-words-quiz/q4 | Exod 20:1-17 | unsupported | 20:1-17 lists the commands but says nothing about Jewish or Christian traditions or how they number them; the answer rests on outside knowledge. | Rewrite to a text-based prompt, e.g. 'What does 20:4 forbid making?', or move this item to a non-passage note. |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| exodus-chapter-2/q3 | Exod 2:21 | supported | 2:21 says only 'the man'; the explanation's name 'Reuel' is from 2:18, outside the ref. | ref: "Exod 2:18-21" |
| exodus-chapter-7/q2 | Exod 7:12 | supported | 7:12 says 'each one' and 'the other staffs' without naming the magicians; the magicians are in 7:11. | ref: "Exod 7:11-12" |
| exodus-chapter-22/q2 | Exod 22:26 | supported | Explanation's 'because it is his only covering' is 22:27, outside the ref. | ref: "Exod 22:26-27" |
| dwelling-among-them-quiz/q4 | Exod 31:2-3 | supported | Explanation's 'work in gold, silver and bronze' is 31:4, outside the ref. | ref: "Exod 31:2-4" |
| jethros-advice-quiz/q1 | Exod 18:5 | supported | Explanation's 'the priest of Midian' is 18:1, not in 18:5. | ref: "Exod 18:1, 5" (or drop 'the priest of Midian') |
| passover-lamb-quiz/q2 | Exod 12:46 | supported | Explanation 'John sees this fulfilled at the cross' is not in 12:46 (it is John 19:36). | ref: "Exod 12:46; John 19:36" |
| ten-words-quiz/q3 | Exod 20:19 | supported | Explanation's 'the people tremble' is 20:18, outside the ref. | ref: "Exod 20:18-19" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 53 questions, 1 not covered, 2 partly covered, 4 with a page that doesn't point to the answer, 8 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| a-new-king-quiz/q1 | partly | yes | Page 1 says the king sees the Israelites as a threat and that Jacob's family has grown into a people, and page 2 hints at it ('fails to shrink them'), but the idea never says outright that he fears how numerous they have become. | add to page 1: 'He fears how numerous they have become, and that they might join Egypt's enemies in a war.' |
| drawn-from-the-water-quiz/q3 | partly | yes | Page 3 says Moses kills an Egyptian and flees to Midian, but never says Pharaoh heard of it and sought to kill him, which is the marked answer. | add to page 3: 'When Pharaoh hears of it and seeks to kill him, Moses flees to Midian.' |
| dwelling-among-them-quiz/q4 | no | no | Page 3 says craftsmen filled with God's Spirit are named to build it, but the idea never gives the name Bezalel. | add to page 3: 'chief among them Bezalel, whom God fills with his Spirit', or replace the question with one about what the Spirit-filled craftsmen are named to do. |
| jethros-advice-quiz/q3 | yes | no | The kind of leaders (capable, trustworthy men who fear God) is given on page 2, not page 3; page 3 only gives the levels of leaders. | page: 2 |
| ten-words-quiz/q2 | yes | no | Page 2 lists 'honor your parents' but not its promise of long life in the land; only the Exod 20:12 quote states the promise, so no page explains the answer. | add to page 2: 'honor your parents, the one command with a promise of long life in the land' |
| ten-words-quiz/q4 | yes | no | The answer is on page 4 (traditions count the sentences into ten differently), not page 3. | page: 4 |

Covered, but no page set (suggested page, so a wrong answer can send the reader back): in-the-wilderness-quiz/q1 (page: 1), in-the-wilderness-quiz/q2 (page: 1), in-the-wilderness-quiz/q3 (page: 2), in-the-wilderness-quiz/q4 (page: 4), passover-lamb-quiz/q1 (page: 1), passover-lamb-quiz/q2 (page: 3), passover-lamb-quiz/q3 (page: 3), passover-lamb-quiz/q4 (page: 3)
