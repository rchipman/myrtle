# Ezekiel quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

208 questions: 7 need a fix, 5 small (explanation reaches past the ref), 196 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| ezekiel-chapter-31/q3 | Ezek 31:10 | ambiguous | 31:10 gives the tree's pride only as a 'since' clause; the tree being cut down (the consequence) is in 31:11-12, not printed. | ref: "Ezek 31:10-12" |
| ezekiel-chapter-42/q3 | Ezek 42:17 | unsupported | 42:17 gives only the north side as 500 cubits; 'each side of the wall around the temple area' needs 42:16-20. | ref: "Ezek 42:16-20" |
| ezekiel-chapter-47/q2 | Ezek 47:4 | ambiguous | 47:4 shows only two measurements (knee-deep, then waist-deep); the first, ankle-deep one is in 47:3, so 'third thousand cubits' cannot be counted from the printed verse. | ref: "Ezek 47:3-4" |
| dry-bones-quiz/q4 | Ezek 37:17 | ambiguous | 37:17 is God's command ('join them together'); it does not say Ezekiel did it, and the two sticks are introduced in 37:16. | prompt: "What did God tell Ezekiel to do with the two sticks?"; ref: "Ezek 37:16-17" |
| signs-in-the-street-quiz/q3 | Ezek 5:2 | ambiguous | 5:2 is a command ('you are to burn up a third...'), not a report of what Ezekiel did; the shaving and dividing of the hair are in 5:1. | prompt: "What was Ezekiel to do with the hair he shaved off?"; ref: "Ezek 5:1-2" |
| signs-in-the-street-quiz/q4 | Ezek 12:11 | ambiguous | 12:11 is a command ('You are to say') and does not mention digging through the wall with his bags (12:7). | prompt: "After digging through the wall with his bags, what was Ezekiel to tell the people?"; ref: "Ezek 12:7; 12:11" |
| the-river-of-life-quiz/q2 | Ezek 47:5 | ambiguous | 47:5 says 'once again he measured'; that this is the fourth thousand cubits needs 47:3-4. | ref: "Ezek 47:3-5" |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| ezekiel-chapter-16/q1 | Ezek 16:6 | supported | Answer 'Live!' is in 16:6, but the prompt's 'abandoned baby lying in the open field' comes from 16:4-5, outside the ref. | ref: "Ezek 16:5-6" |
| ezekiel-chapter-29/q3 | Ezek 29:19 | supported | 29:19 gives Egypt as wages for his army, but the prompt's 'labor against Tyre' is from 29:18, outside the ref. | ref: "Ezek 29:18-19" |
| ezekiel-chapter-41/q3 | Ezek 41:19 | supported | 41:19 gives a man's and a young lion's face but never mentions cherubim or that each had two faces; that is 41:18. | ref: "Ezek 41:18-19" |
| ezekiel-chapter-44/q1 | Ezek 44:2 | supported | 44:2 says 'this gate' without saying it is the east gate; that identification is in 44:1. | ref: "Ezek 44:1-2" |
| the-glory-comes-home-quiz/q4 | Ezek 44:2 | supported | 44:2 says 'this gate' without saying it is the east gate; that identification is in 44:1. | ref: "Ezek 44:1-2" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 64 questions, 0 not covered, 1 partly covered, 3 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| the-fall-of-tyre-quiz/q2 | yes | no | The answer 'I am perfect in beauty' appears only in the 27:3 quote. Page 2 describes the ship lament but never gives Tyre's boast, so a reader sent back to page 2 will not find it. | add a sentence to page 2: 'Tyre had boasted, I am perfect in beauty.' |
| the-glory-departs-quiz/q2 | partly | yes | Page 1 says the men were bowing to the sun with their backs to God's house, but never says they faced east; getting 'east' needs outside knowledge of the temple's orientation. | add to page 1: 'men bowing east to the sun with their backs to God's house', or reword the question to ask what the men were bowing to. |
| the-watchman-quiz/q3 | yes | no | The answer is on page 4 (and in the 33:11 quote), not page 3. Page 3 only says the charge is repeated in chapter 33 and covers Ezekiel's silence. | page: 4 |
| wheels-within-wheels-quiz/q3 | yes | no | Page 1 only says each creature had four faces; the four faces (a man, a lion, an ox and an eagle) are listed on page 5, not page 4, which is about the merkabah tradition. | page: 5 |
