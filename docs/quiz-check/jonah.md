# Jonah quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

32 questions: 3 need a fix, 0 small (explanation reaches past the ref), 29 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| jonah-chapter-1/q3 | Jonah 1:13 | ambiguous | 1:13 shows the rowing, but the prompt's 'before throwing Jonah into the sea' rests on 1:15, which is not printed, so the order is not shown. | ref: "Jonah 1:13-15" |
| jonah-chapter-4/q1 | Jonah 4:1 | ambiguous | 4:1 gives the anger, but nothing printed says it was because God spared Nineveh (that is 3:10). | ref: "Jonah 3:10; 4:1" |
| running-from-god-quiz/q4 | Jonah 1:16 | ambiguous | 1:16 gives the sacrifice and vows, but 'once the sea grew calm' is 1:15, outside the ref. | ref: "Jonah 1:15-16" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 20 questions, 0 not covered, 0 partly covered, 0 with a page that doesn't point to the answer, 20 with no page set.

Covered, but no page set (suggested page, so a wrong answer can send the reader back): a-prayer-from-the-deep-quiz/q1 (page: 1), a-prayer-from-the-deep-quiz/q2 (page: 2), a-prayer-from-the-deep-quiz/q3 (page: 3), a-prayer-from-the-deep-quiz/q4 (page: 3), running-from-god-quiz/q1 (page: 1), running-from-god-quiz/q2 (page: 2), running-from-god-quiz/q3 (page: 3), running-from-god-quiz/q4 (page: 3), should-i-not-care-quiz/q1 (page: 1), should-i-not-care-quiz/q2 (page: 2), should-i-not-care-quiz/q3 (page: 2), should-i-not-care-quiz/q4 (page: 3), the-city-that-turned-quiz/q1 (page: 1), the-city-that-turned-quiz/q2 (page: 2), the-city-that-turned-quiz/q3 (page: 2), the-city-that-turned-quiz/q4 (page: 3), three-days-in-the-fish-quiz/q1 (page: 1), three-days-in-the-fish-quiz/q2 (page: 2), three-days-in-the-fish-quiz/q3 (page: 2), three-days-in-the-fish-quiz/q4 (page: 3)
