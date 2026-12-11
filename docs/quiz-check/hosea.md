# Hosea quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

81 questions: 2 need a fix, 1 small (explanation reaches past the ref), 78 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| mercy-not-sacrifice-quiz/q2 | Hos 6:4 | ambiguous | 6:4 addresses Ephraim and Judah, not 'Israel'; the prompt's 'Israel's loyalty' misstates who is addressed. | Prompt: 'What does God say the loyalty of Ephraim and Judah is like?' |
| o-death-where-is-your-sting-quiz/q1 | Hos 12:3 | unsupported | 12:3 says only 'he grasped his brother's heel'; Jacob is named in 12:2, outside the ref, so the printed verse does not establish Jacob over Esau. | ref: "Hos 12:2-3" |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| mercy-not-sacrifice-quiz/q4 | Matt 9:13 | supported | Answer is in 9:13, but the prompt's 'Jesus' and 'the Pharisees' come from 9:11-12, outside the printed verse. | ref: "Matt 9:11-13" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 39 questions, 0 not covered, 0 partly covered, 2 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| hosea-and-gomer-quiz/q1 | yes | no | Only the Hos 1:1 quote says Hosea was the son of Beeri; no page mentions Beeri, so page 1 does not explain the answer. | add to page 1: 'Hosea son of Beeri lived in the northern kingdom...' |
| hosea-and-gomer-quiz/q2 | yes | no | The reason (the land has been unfaithful to the LORD) is stated on page 1, not page 2; page 2 explains the marriage picture in general. | page: 1 |
