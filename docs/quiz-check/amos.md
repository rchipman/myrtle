# Amos quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

63 questions: 11 need a fix, 0 small (explanation reaches past the ref), 52 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| amos-chapter-7/q3 | Amos 7:17 | ambiguous | 7:17 says 'your land' but never names the addressee; that it is Amaziah is only clear from 7:16. | ref: "Amos 7:16-17" |
| a-basket-of-summer-fruit-quiz/q1 | Amos 8:1 | ambiguous | 8:1 gives the basket vision but nothing in it makes it the 'fourth' vision; the count needs 7:1-9. | Prompt: 'What did the Lord GOD show Amos in Amos 8:1?' (or ref: "Amos 7:1; 7:4; 7:7; 8:1") |
| for-three-transgressions-quiz/q2 | Amos 1:3 | ambiguous | 1:3 shows only the Damascus oracle, so 'each oracle' is not established; it also opens with 'This is what the LORD says', not the marked phrase. | ref: "Amos 1:3; 1:6; 1:9; 2:1"; prompt: 'What charge formula is repeated in each oracle against the nations?' |
| let-justice-roll-down-quiz/q4 | Amos 5:24 | unsupported | 5:24 says nothing about Martin Luther King Jr. or 1963; the passage cannot back that historical claim. | Rewrite prompt as 'Which line from Amos 5:24 is often quoted in calls for justice?' or drop the question. |
| prepare-to-meet-your-god-quiz/q4 | Amos 4:6 | ambiguous | 4:6 shows the line once; that it repeats after each disaster needs 4:8-11. | ref: "Amos 4:6-11" |
| the-fallen-tent-of-david-quiz/q4 | Acts 15:13 | ambiguous | Acts 15:13 names James speaking but mentions no council in Jerusalem and no quotation of Amos. | ref: "Acts 15:13-17" |
| the-plumb-line-quiz/q1 | Amos 7:1 | ambiguous | 7:1 gives the locust vision but does not establish it is the 'first' vision. Minor; the answer is otherwise clear. | Prompt: 'What did the Lord GOD show Amos in Amos 7:1?' |
| the-plumb-line-quiz/q3 | Amos 7:4 | ambiguous | 7:4 gives the fire vision but nothing in it makes it the 'second' vision. | ref: "Amos 7:1; 7:4" (or prompt: 'What did the Lord GOD show Amos in Amos 7:4?') |
| the-plumb-line-quiz/q4 | Amos 7:7 | ambiguous | 7:7 gives the plumb line vision but does not establish it is the 'third' vision. | ref: "Amos 7:1; 7:4; 7:7" (or prompt: 'What was in the Lord's hand in Amos 7:7?') |
| two-years-before-the-earthquake-quiz/q1 | Amos 9:1 | ambiguous | 9:1 shows the Lord beside the altar but does not make this the 'fifth' vision. | Prompt: 'Where did Amos see the Lord standing in Amos 9:1?' |
| two-years-before-the-earthquake-quiz/q3 | Zech 14:5 | unsupported | Zech 14:5 recalls the earthquake in Uzziah's days but never names Zechariah as the prophet speaking. | ref: "Zech 1:1; 14:5" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 36 questions, 0 not covered, 0 partly covered, 0 with a page that doesn't point to the answer, 0 with no page set.
