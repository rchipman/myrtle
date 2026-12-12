# Hebrews quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

87 questions: 15 need a fix, 0 small (explanation reaches past the ref), 72 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| hebrews-chapter-6/q1 | Heb 6:2 | ambiguous | The prompt asks about the elementary teachings 'in 6:1-2', but only 6:2 is printed; the list in 6:2 is not identified as elementary teachings without 6:1. | ref: "Heb 6:1-2" |
| a-better-covenant-quiz/q2 | Heb 8:8 | unsupported | 8:8 quotes the new-covenant promise but never names Jeremiah; the prophet's name is not in the passage. | Rewrite the prompt to one the verse answers, e.g. 'With whom does God promise a new covenant in 8:8?' (the house of Israel and the house of Judah), or accept that the name comes only from the idea text. |
| a-better-covenant-quiz/q4 | Heb 8:13 | unsupported | 8:13 says nothing about the Catholic Church or 1965; the explanation's 'Nostra aetate' is not in the passage either. | Replace with a question 8:13 answers, e.g. 'What did God make obsolete by speaking of a new covenant?' (the first covenant). |
| a-priest-like-melchizedek-quiz/q4 | Heb 7:3 | unsupported | 7:3 says nothing about Qumran or any scroll; the answer '11Q13' and the explanation come from outside the passage. | Replace with a question 7:3 answers, e.g. 'Whom is Melchizedek made like in 7:3?' (the Son of God). |
| an-anchor-for-the-soul-quiz/q4 | Heb 6:4-6 | unsupported | 6:4-6 states the warning but says nothing about Arminian, Wesleyan or Reformed readers; the answer and explanation are about later interpretation. | Replace with a question 6:4-6 answers, e.g. 'What does 6:6 say those who fall away are doing to the Son of God?' (crucifying Him all over again). |
| by-faith-quiz/q4 | Heb 11:31 | ambiguous | 11:31 names Rahab but does not mention Jericho, so 'woman of Jericho' is not established by the printed verse; Jericho is in 11:30. | ref: "Heb 11:30-31" |
| draw-near-and-hold-fast-quiz/q4 | Heb 10:38 | unsupported | 10:38 quotes 'My righteous one will live by faith' but never names Habakkuk. | Rewrite the prompt to one the verse answers, e.g. 'How will My righteous one live, according to 10:38?' (by faith). |
| god-has-spoken-by-his-son-quiz/q4 | Heb 1:13 | ambiguous | 1:13 gives the quotation but does not say it is from a psalm or that it ends the chapter's quotations about the Son. | Rewrite the prompt: 'What did God never say to any angel, according to 1:13?' |
| once-for-all-quiz/q1 | Heb 9:7 | ambiguous | 9:7 says the high priest entered 'the second room' once a year; the passage does not identify it as the Most Holy Place (that is 9:3). | ref: "Heb 9:3; 9:7", or change the prompt to 'the second room' |
| once-for-all-quiz/q4 | Heb 9:16 | unsupported | 9:16 speaks of a will but says nothing about the Greek word diatheke or its meaning 'covenant'. | Replace with a question 9:16 answers, e.g. 'In the case of a will, whose death must be established?' (the one who made it). |
| run-the-race-quiz/q4 | Heb 12:1 | unsupported | 12:1 mentions a cloud of witnesses but nothing about the Greek word martys or the English word martyr. | Replace with a question 12:1 answers, e.g. 'What are the runners told to throw off?' (every encumbrance and the sin that so easily entangles). |
| such-a-great-salvation-quiz/q2 | Heb 2:9 | ambiguous | 2:9 says Jesus 'was made a little lower than the angels, now crowned'; it never says 'for a while', and 'a little lower' can be read as degree rather than duration. | Rewrite the prompt: 'With what is Jesus now crowned, according to 2:9?' (glory and honor), or ref: "Heb 2:7-9" if the BSB note 'for a little while' is printed. |
| such-a-great-salvation-quiz/q4 | Heb 2:10 | unsupported | 2:10 uses the word 'author' but says nothing about the Greek word or its meaning 'pioneer'. | Replace with a question 2:10 answers, e.g. 'How was the author of salvation made perfect?' (through suffering). |
| today-if-you-hear-his-voice-quiz/q1 | Heb 3:6 | ambiguous | 3:6 says Christ is faithful as the Son over God's house but does not mention Moses or that he was a servant; that contrast is in 3:5. | ref: "Heb 3:5-6" |
| today-if-you-hear-his-voice-quiz/q2 | Heb 3:7-8 | unsupported | 3:7-8 quotes 'Today, if you hear His voice' but never names Psalm 95. | Rewrite the prompt to one the verses answer, e.g. 'What does the Holy Spirit say not to do today?' (harden your hearts). |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 48 questions, 0 not covered, 1 partly covered, 0 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| a-priest-like-melchizedek-quiz/q4 | partly | yes | Page 5 says 'a scroll from Qumran Cave 11' but never gives its name 11Q13, so the reader must guess the label. | add to page 5: 'a scroll from Qumran Cave 11, known as 11Q13,' or change the question to 'In which Qumran cave was the Melchizedek scroll found?' |
