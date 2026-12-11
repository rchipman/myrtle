# Revelation quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

122 questions: 6 need a fix, 0 small (explanation reaches past the ref), 116 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| revelation-chapter-6/q1 | Rev 6:4 | ambiguous | 6:4 says only 'another horse' went forth; nothing in the printed verse makes it the second horse (the second seal is 6:3). | ref: "Rev 6:3-4" |
| revelation-chapter-16/q3 | Rev 16:21 | ambiguous | 16:21 describes the hailstones but never says this is the seventh bowl (that is 16:17). | ref: "Rev 16:17; 16:21" |
| john-on-patmos-quiz/q3 | Rev 1:13 | ambiguous | 1:13 says only 'among the lampstands'; 'seven golden' lampstands is stated in 1:12, outside the ref. | ref: "Rev 1:12-13" |
| the-seven-churches-quiz/q2 | Rev 2:10 | unsupported | The answer is the church's name, but 2:10 never names Smyrna (the address to Smyrna is 2:8). | ref: "Rev 2:8-10" |
| the-thousand-years-quiz/q2 | Rev 20:5 | ambiguous | Printed alone, 20:5 attaches 'This is the first resurrection' to a sentence about the rest of the dead; those who come to life and reign with Christ are in 20:4. | ref: "Rev 20:4-5" |
| the-two-beasts-quiz/q4 | Rev 13:18 | ambiguous | Asked 'what the number of the beast is', 13:18's direct answer is 666; 'the number of a man' answers a different question. | Reword prompt: 'Whose number does John say the number of the beast is?' |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 56 questions, 0 not covered, 0 partly covered, 6 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| the-rider-on-the-white-horse-quiz/q1 | yes | no | The angel stopping John and saying 'Worship God!' is on page 2, not page 1. | page: 2 |
| the-seven-churches-quiz/q1 | yes | no | Ephesus 'abandoned your first love' is on page 2; page 1 only lists the churches and the pattern. | page: 2 |
| the-throne-room-quiz/q2 | yes | no | The twenty-four elders are on page 2, not page 1. | page: 2 |
| the-throne-room-quiz/q3 | yes | no | The sea of glass before the throne is on page 2, not page 1. | page: 2 |
| the-throne-room-quiz/q4 | yes | no | The elders casting their crowns before the throne is on page 4, not page 3. | page: 4 |
| the-tree-of-life-quiz/q2 | yes | no | The leaves 'for the healing of the nations' are on page 1; page 2 is about the curse and seeing God's face. | page: 1 |
