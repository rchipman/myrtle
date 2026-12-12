# Daniel quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

88 questions: 2 need a fix, 2 small (explanation reaches past the ref), 84 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| daniel-chapter-2/q1 | Dan 2:11 | ambiguous | 2:11 says only that 'what the king requests' is too hard; the printed verse never says the request is to tell his dream, nor names the astrologers as speakers. | ref: "Dan 2:9-11" |
| seventy-weeks-quiz/q4 | Dan 9:24 | unsupported | 9:24 says only 'seventy weeks are decreed'; reading them as weeks of years (490) and linking to Jeremiah's seventy years is interpretation, not in the passage. | Rewrite to ask what the seventy weeks were decreed to do (9:24), e.g. answer 'Put an end to sin and make atonement for iniquity'; or drop the question. |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| daniel-chapter-6/q1 | Dan 6:2 | supported | 6:2 gives three administrators including Daniel, but Darius (named in prompt and explanation) appears only in 6:1. | ref: "Dan 6:1-2" |
| daniel-chapter-9/q3 | Dan 9:23 | supported | 9:23 supports 'for you are highly precious', but the speaker is not named there; the explanation's 'Gabriel came' is from 9:21. | ref: "Dan 9:21-23" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 52 questions, 1 not covered, 0 partly covered, 1 with a page that doesn't point to the answer, 4 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| not-with-the-kings-food-quiz/q4 | no | no | Page 1 only says the young men are given Babylonian names, and page 5 names only Abednego. The idea never says Daniel was named Belteshazzar. | add a sentence to page 1: 'Daniel is renamed Belteshazzar, and his friends become Shadrach, Meshach and Abednego.', or replace the question with one about why they were given new names (page 5) |

Covered, but no page set (suggested page, so a wrong answer can send the reader back): one-like-a-son-of-man-quiz/q1 (page: 1), one-like-a-son-of-man-quiz/q2 (page: 2), one-like-a-son-of-man-quiz/q3 (page: 2), one-like-a-son-of-man-quiz/q4 (page: 3)
