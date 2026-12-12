# Zechariah quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

89 questions: 2 need a fix, 1 small (explanation reaches past the ref), 86 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| zechariah-chapter-1/q1 | Zech 1:12 | ambiguous | In 1:12 it is the angel of the LORD who speaks of seventy years of anger, asking the LORD; the prompt says the LORD said it. | prompt: 'According to the angel of the LORD, how long had God been angry with Jerusalem and Judah's cities?' |
| zechariah-chapter-7/q1 | Zech 7:1 | ambiguous | 7:1 dates the word to Zechariah in Darius' fourth year but never mentions Bethel or a question; the Bethel delegation is in 7:2-3. | ref: "Zech 7:1-3" |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| king-on-a-donkey-quiz/q4 | John 19:37 | supported | Explanation's 'after the soldier's spear' is from John 19:34, outside the ref. | ref: "John 19:34-37" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 47 questions, 0 not covered, 0 partly covered, 0 with a page that doesn't point to the answer, 47 with no page set.

Covered, but no page set (suggested page, so a wrong answer can send the reader back): a-crown-for-joshua-quiz/q1 (page: 1), a-crown-for-joshua-quiz/q2 (page: 2), a-crown-for-joshua-quiz/q3 (page: 3), a-fountain-opened-quiz/q1 (page: 2), a-fountain-opened-quiz/q2 (page: 3), a-fountain-opened-quiz/q3 (page: 3), a-fountain-opened-quiz/q4 (page: 4), a-wall-of-fire-quiz/q1 (page: 1), a-wall-of-fire-quiz/q2 (page: 1), a-wall-of-fire-quiz/q3 (page: 1), children-in-the-streets-quiz/q1 (page: 1), children-in-the-streets-quiz/q2 (page: 2), children-in-the-streets-quiz/q3 (page: 3), clean-clothes-quiz/q1 (page: 1), clean-clothes-quiz/q2 (page: 2), clean-clothes-quiz/q3 (page: 2), clean-clothes-quiz/q4 (page: 3), fasts-into-feasts-quiz/q1 (page: 1), fasts-into-feasts-quiz/q2 (page: 2), fasts-into-feasts-quiz/q3 (page: 2), fasts-into-feasts-quiz/q4 (page: 3), king-on-a-donkey-quiz/q1 (page: 1), king-on-a-donkey-quiz/q2 (page: 2), king-on-a-donkey-quiz/q3 (page: 3), king-on-a-donkey-quiz/q4 (page: 3), living-waters-quiz/q1 (page: 1), living-waters-quiz/q2 (page: 2), living-waters-quiz/q3 (page: 3), living-waters-quiz/q4 (page: 3), not-by-might-quiz/q1 (page: 1), not-by-might-quiz/q2 (page: 2), not-by-might-quiz/q3 (page: 2), not-by-might-quiz/q4 (page: 3), return-to-me-quiz/q1 (page: 2), return-to-me-quiz/q2 (page: 1), return-to-me-quiz/q3 (page: 3), rider-among-the-myrtles-quiz/q1 (page: 1), rider-among-the-myrtles-quiz/q2 (page: 1), rider-among-the-myrtles-quiz/q3 (page: 2), rider-among-the-myrtles-quiz/q4 (page: 3), the-flying-scroll-quiz/q1 (page: 1), the-flying-scroll-quiz/q2 (page: 1), the-flying-scroll-quiz/q3 (page: 2), the-flying-scroll-quiz/q4 (page: 3), the-two-staffs-quiz/q1 (page: 1), the-two-staffs-quiz/q2 (page: 2), the-two-staffs-quiz/q3 (page: 3)
