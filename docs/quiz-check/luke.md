# Luke quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

136 questions: 1 need a fix, 2 small (explanation reaches past the ref), 133 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| no-room-quiz/q4 | Luke 2:1-7 | unsupported | Luke 2:1-7 shows only that Luke 2 gives no date; it cannot establish that no Gospel gives one (Matthew 2 is a choice) or the 4th-century origin the explanation states. | Rewrite as 'Does Luke's birth account give a date?' with answer 'No, Luke gives no date' (ref Luke 2:1-7), and drop the 4th-century claim from the explanation, or keep it as idea-only trivia outside the scripture check. |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| luke-chapter-1/q2 | Luke 1:20 | supported | Answer is in 1:20, but the explanation names Gabriel, who is named only in 1:19; the prompt's 'after he left the temple' is 1:21-22. | ref: "Luke 1:19-22" |
| zechariah-in-the-temple-quiz/q4 | Luke 1:20 | supported | 1:20 supports the answer, but the explanation's 'Gabriel said' relies on 1:19, outside the ref. | ref: "Luke 1:19-20" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 64 questions, 0 not covered, 0 partly covered, 0 with a page that doesn't point to the answer, 32 with no page set.

Covered, but no page set (suggested page, so a wrong answer can send the reader back): beginning-with-moses-quiz/q1 (page: 1), beginning-with-moses-quiz/q2 (page: 4), beginning-with-moses-quiz/q3 (page: 2), beginning-with-moses-quiz/q4 (page: 5), gabriel-and-mary-quiz/q1 (page: 1), gabriel-and-mary-quiz/q2 (page: 2), gabriel-and-mary-quiz/q3 (page: 2), gabriel-and-mary-quiz/q4 (page: 3), his-name-is-john-quiz/q1 (page: 1), his-name-is-john-quiz/q2 (page: 2), his-name-is-john-quiz/q3 (page: 2), his-name-is-john-quiz/q4 (page: 5), marys-song-quiz/q1 (page: 1), marys-song-quiz/q2 (page: 2), marys-song-quiz/q3 (page: 2), marys-song-quiz/q4 (page: 5), no-room-quiz/q1 (page: 1), no-room-quiz/q2 (page: 1), no-room-quiz/q3 (page: 2), no-room-quiz/q4 (page: 6), shepherds-and-angels-quiz/q1 (page: 1), shepherds-and-angels-quiz/q2 (page: 2), shepherds-and-angels-quiz/q3 (page: 2), shepherds-and-angels-quiz/q4 (page: 3), simeon-and-anna-quiz/q1 (page: 1), simeon-and-anna-quiz/q2 (page: 2), simeon-and-anna-quiz/q3 (page: 2), simeon-and-anna-quiz/q4 (page: 3), zechariah-in-the-temple-quiz/q1 (page: 1), zechariah-in-the-temple-quiz/q2 (page: 2), zechariah-in-the-temple-quiz/q3 (page: 2), zechariah-in-the-temple-quiz/q4 (page: 2)
