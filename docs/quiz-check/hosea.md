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
