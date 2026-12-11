# Judges quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

127 questions: 7 need a fix, 0 small (explanation reaches past the ref), 120 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| ehud-the-left-handed-quiz/q1 | Judg 3:14 | ambiguous | 3:14 says only that Israel served Eglon 18 years; Ehud is not in the verse, and 'ruled over Israel before Ehud' could also describe Cushan-rishathaim (3:8). | ref: "Judg 3:14-15"; prompt: 'Which king did Israel serve for eighteen years before the LORD raised up Ehud?' |
| gideons-three-hundred-quiz/q2 | Judg 7:6 | ambiguous | 7:6 gives the number who lapped (300) but does not say these were the men Gideon kept; that is 7:7. | ref: "Judg 7:6-7" |
| jephthahs-vow-quiz/q1 | Judg 10:8 | unsupported | 10:8 begins 'who that very year...' and never names the oppressor; the Ammonites are not in the printed verse (10:7 would also name the Philistines). | ref: "Judg 11:4-5"; prompt: 'Who was fighting Israel when the elders of Gilead went to get Jephthah?' |
| jephthahs-vow-quiz/q2 | Judg 11:2 | unsupported | 11:2 says only that Jephthah was 'the son of another woman'; that his mother was a prostitute is 11:1. | ref: "Judg 11:1-2" |
| samson-and-delilah-quiz/q4 | Judg 16:23 | ambiguous | 16:23 shows a sacrifice to Dagon but says nothing of a temple or of Samson bringing it down (16:29-30). | ref: "Judg 16:23; 16:29-30" |
| the-cycle-of-the-judges-quiz/q4 | Judg 3:11 | ambiguous | 3:11 says the land had rest forty years until Othniel died, i.e. during his life, not 'after Othniel' as the prompt says. | prompt: 'How long did the land have rest until Othniel son of Kenaz died?' |
| the-thornbush-king-quiz/q2 | Judg 9:14 | ambiguous | 9:14 shows only that the trees finally asked the thornbush; its acceptance is in 9:15. | ref: "Judg 9:14-15" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 64 questions, 0 not covered, 1 partly covered, 1 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| deborah-and-barak-quiz/q2 | partly | yes | Page 1 says Deborah sits under a palm tree in the hills of Ephraim, but never says between Ramah and Bethel, which is part of the marked answer. The palm tree alone lets a reader pick it, so this is a small gap. | add to page 1: 'She sits under a palm tree between Ramah and Bethel in the hills of Ephraim', or shorten the answer to 'Under a palm tree' |
| shibboleth-quiz/q3 | yes | no | The six years of Jephthah's judging are on page 3 ('Jephthah judges six years and dies'), not page 2. | page: 3 |
