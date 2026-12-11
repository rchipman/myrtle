# Esther quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

73 questions: 5 need a fix, 0 small (explanation reaches past the ref), 68 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| esther-chapter-1/q3 | Esth 1:10 | ambiguous | 1:10 names the seven eunuchs but breaks off mid-sentence; that they were sent to bring Vashti is in 1:11, outside the ref. | ref: "Esth 1:10-11" |
| esther-chapter-4/q1 | Esth 4:2 | ambiguous | 4:2 says only 'he'; nothing in the printed verse identifies him as Mordecai (named in 4:1). | ref: "Esth 4:1-2" |
| esther-chapter-6/q2 | Esth 6:8 | ambiguous | 6:8 is a speech fragment with no speaker; that Haman proposed it for the man the king delights to honor is in 6:6-7. | ref: "Esth 6:6-8" |
| an-orphan-becomes-queen-quiz/q1 | Esth 2:7 | ambiguous | 2:7 gives Hadassah as Esther's other name but does not say it is her Hebrew name. | prompt: "What other name did Esther have?" |
| the-queen-who-said-no-quiz/q3 | Esth 1:21 | ambiguous | 1:21 says the king did as Memucan advised but not what the advice was; removing Vashti is in 1:19. | ref: "Esth 1:19-21" (or drop 'to remove Vashti' from the prompt) |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 43 questions, 0 not covered, 0 partly covered, 1 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| an-orphan-becomes-queen-quiz/q1 | yes | no | Page 1 is about the search for a new queen and never mentions Hadassah. Page 2 gives her name as Hadassah, also called Esther, and page 5 says Hadassah is Hebrew for myrtle, which is what makes it her Hebrew name. | page: 5 |
