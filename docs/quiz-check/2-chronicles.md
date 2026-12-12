# 2 Chronicles quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

168 questions: 7 need a fix, 0 small (explanation reaches past the ref), 161 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| 2-chronicles-chapter-1/q1 | 2Chr 1:6 | unsupported | 1:6 says only that Solomon offered sacrifices 'there'; Gibeon is never named in the printed verse. | ref: "2Chr 1:3-6" |
| 2-chronicles-chapter-1/q2 | 2Chr 1:11 | ambiguous | 1:11 is only the 'since...' clause; the promise of riches, wealth and honor comes in 1:12, so the passage never says God gave riches. | ref: "2Chr 1:11-12" |
| 2-chronicles-chapter-2/q1 | 2Chr 2:3 | ambiguous | 2:3 implies a request for cedars but says nothing about a skilled craftsman, which the prompt includes. | ref: "2Chr 2:3; 2:7-8", or drop 'and a skilled craftsman' from the prompt |
| 2-chronicles-chapter-30/q1 | 2Chr 30:3 | ambiguous | 30:3 is a fragment about keeping 'it' late; neither the Passover nor the second month is named (that is 30:2), and the verse gives a second reason (people not gathered). | ref: "2Chr 30:2-3" |
| 2-chronicles-chapter-34/q1 | 2Chr 34:3 | unsupported | 34:3 gives 'the eighth year of his reign, while he was still young' but no age; 'Sixteen' needs his accession age from 34:1. | ref: "2Chr 34:1-3" |
| let-him-go-up-quiz/q4 | 2Chr 36:23 | unsupported | 36:23 shows Cyrus's proclamation ending 'may he go up', but nothing in the printed verse establishes that these are the last words of the book. | prompt: "How does Cyrus's proclamation end?" |
| rehoboam-humbles-himself-quiz/q2 | 2Chr 11:4 | ambiguous | 11:4 gives the LORD's word and that they turned back, but the marked answer names Shemaiah, who appears only in 11:2. | ref: "2Chr 11:2-4" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 60 questions, 0 not covered, 2 partly covered, 0 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| hezekiah-opens-the-doors-quiz/q2 | partly | yes | Page 2 says Hezekiah sent letters 'all through the north, from Beersheba to Dan, inviting the tribes', but never names Ephraim and Manasseh. A reader can only get the answer by elimination or outside knowledge. | add to page 2: 'He wrote letters to Ephraim and Manasseh...', or change the answer to 'The tribes of the north' |
| when-he-became-powerful-quiz/q2 | partly | yes | Page 1 says Amaziah 'brought home the gods of Edom', but the answer says 'the gods of the Seirites', a name the idea never uses or links to Edom. | change the answer to 'The gods of Edom', or add to page 1: 'the gods of Edom (the Seirites)' |
