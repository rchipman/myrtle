# Isaiah quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

261 questions: 7 need a fix, 1 small (explanation reaches past the ref), 253 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| isaiah-chapter-6/q3 | Isa 6:6 | ambiguous | 6:6 only says the seraph held a glowing coal taken from the altar; touching Isaiah's mouth is in 6:7, outside the ref. | ref: "Isa 6:6-7" |
| cyrus-my-anointed-quiz/q2 | Isa 44:28 | ambiguous | In 44:28 the LORD is the one 'who says of Jerusalem, She will be rebuilt'; the prompt attributes the saying to Cyrus. | Prompt: 'What does God say of Jerusalem in Isaiah 44:28?' |
| here-am-i-quiz/q3 | Isa 6:6 | ambiguous | 6:6 shows the coal in the seraph's hand but never says it touched Isaiah's lips; that is 6:7. | ref: "Isa 6:6-7" |
| light-to-the-nations-quiz/q4 | Luke 2:32 | unsupported | Luke 2:32 does not name the speaker; Simeon is named in 2:25 and 2:28. | ref: "Luke 2:25-32" (or "Luke 2:28-32") |
| new-heavens-new-earth-quiz/q3 | Isa 66:13 | ambiguous | 66:13 says God will comfort 'you', who will be consoled over Jerusalem; it does not say God comforts Jerusalem itself. | Prompt: 'How will God comfort His people?' |
| suffering-servant-quiz/q1 | Isa 52:13 | unsupported | 52:13 says nothing about how many servant songs there are; 'four' is a scholarly convention, and the explanation's 52:13-53:12 span is not in the ref. | Replace with a question the text answers, e.g. 'What does God say His Servant will do in 52:13?' (Prosper), or drop the question. |
| suffering-servant-quiz/q4 | Isa 49:3 | unsupported | 49:3 calls Israel the servant but says nothing about Jewish tradition or the Middle Ages, which is what the prompt asks. | Prompt: 'In Isaiah 49:3, whom does God call My Servant?' (keep choices), or move the tradition point into the explanation only. |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| suffering-servant-quiz/q3 | Acts 8:27-32 | supported | Answer fits 8:27-32, but the explanation's 'on the road to Gaza' is from 8:26, outside the ref. | ref: "Acts 8:26-32" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 63 questions, 0 not covered, 2 partly covered, 0 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| cyrus-my-anointed-quiz/q4 | partly | yes | Page 2 says only that the book of Ezra says Cyrus let the exiles go home and rebuild the temple. It never says Cyrus claimed the LORD appointed him to build a house for Him at Jerusalem, so the reader must equate 'rebuild the temple' with the answer, and 'took Babylon' on the same page makes 'Destroy Babylon' a tempting distractor. | add a sentence to page 2: 'In Ezra, Cyrus announces that the LORD, the God of heaven, has appointed him to build a house for Him at Jerusalem.' |
| sign-of-immanuel-quiz/q3 | partly | yes | Page 2 says only that Ahaz refused, piously. The words the question asks for ('I will not ask; I will not test the LORD') appear nowhere in the idea text or its quotes; the reader can only pick the answer because it is the one option that is a refusal. | add to page 2: 'Ahaz refused, piously: I will not ask; I will not test the LORD.' (or add Isa 7:12 as a quote) |
