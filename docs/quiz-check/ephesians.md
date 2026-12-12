# Ephesians quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

54 questions: 7 need a fix, 0 small (explanation reaches past the ref), 47 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| ephesians-chapter-1/q2 | Eph 1:14 | ambiguous | 1:14 begins 'who is the pledge'; the antecedent, the Holy Spirit, is named only in 1:13, so the printed verse never says the Spirit is the pledge. | ref: "Eph 1:13-14" |
| ephesians-chapter-5/q3 | Eph 5:31 | unsupported | 5:31 gives the quotation but never names its source; 'Genesis 2:24' in the explanation is not in the passage. | Rewrite prompt: 'According to 5:31, what will the two become?' with answer 'One flesh', or drop the source question. |
| every-spiritual-blessing-quiz/q3 | Eph 1:14 | ambiguous | 1:14 says 'who is the pledge of our inheritance'; that 'who' is the Holy Spirit is stated only in 1:13. | ref: "Eph 1:13-14" |
| every-spiritual-blessing-quiz/q4 | Eph 1:4 | unsupported | 1:4 says only 'He chose us in Him'; it names no interpretive view, so 'corporate election' cannot be established from the passage. | Replace with a question the verse answers, e.g. 'For what purpose did God choose us in Him?' answer 'To be holy and blameless in His presence'; or keep as an idea-text question only if the checker accepts non-scripture items. |
| one-body-and-many-gifts-quiz/q2 | Eph 4:8 | unsupported | 4:8 says only 'this is why it says' and gives the quote; it never names Psalm 68 (the explanation's 'Psalm 68:18' is not in the passage). | ref: "Eph 4:8; Ps 68:18", or rewrite prompt: 'According to 4:8, what did He give when He ascended on high?' answer 'Gifts to men'. |
| submit-to-one-another-quiz/q4 | Eph 6:5 | unsupported | 6:5 is the verse itself; nothing in it mentions an 1807 Slave Bible or what it kept or left out, and the explanation's KJV wording is not the printed text. | Replace with a question from 6:5, e.g. 'Slaves are to obey their earthly masters just as they would obey whom?' answer 'Christ'; or mark as a history question outside the scripture check. |
| the-eyes-of-your-heart-quiz/q3 | Eph 1:23 | ambiguous | 1:23 begins 'which is His body'; the antecedent 'the church' is in 1:22, so the printed verse alone does not say the church is His body. | ref: "Eph 1:22-23" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 36 questions, 0 not covered, 1 partly covered, 0 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| every-spiritual-blessing-quiz/q4 | partly | yes | Page 3 describes the view (God choosing a people, the church, in Christ) but never gives it the name 'corporate election', so the reader must already know the term. | add to page 3: 'This is often called corporate election.', or rewrite the question to ask what that second view says rather than its name. |
