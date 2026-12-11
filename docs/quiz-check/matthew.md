# Matthew quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

147 questions: 11 need a fix, 2 small (explanation reaches past the ref), 134 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| matthew-chapter-20/q1 | Matt 20:9 | ambiguous | 20:9 says the eleventh-hour workers each received a denarius, but 'the same as everyone' is not in the printed verse; the earlier workers' pay is in 20:10. | ref: "Matt 20:9-10", or change the choice to 'A denarius each' |
| matthew-chapter-21/q3 | Matt 21:39 | unsupported | 21:39 says only that they killed 'him'; nothing in the printed verse identifies him as the owner's son, which the explanation asserts. | ref: "Matt 21:37-39" |
| matthew-chapter-22/q2 | Matt 22:21 | ambiguous | 22:21 gives the answer 'Caesar's' but the question about the image is in 22:20, so the printed verse never says whose image was on the coin. | ref: "Matt 22:20-21" |
| matthew-chapter-25/q1 | Matt 25:3 | ambiguous | 25:3 says they did not take 'any extra oil'; the choice ('took no oil') and the explanation ('did not take along any oil') drop 'extra'. | choice: 'They took no extra oil'; explanation: quote 25:3 exactly ('did not take along any extra oil') |
| a-tax-collector-called-matthew-quiz/q3 | Matt 9:13 | unsupported | 9:13 quotes 'I desire mercy, not sacrifice' without naming the prophet; the Hosea 6:6 source is not in the printed passage. | ref: "Hos 6:6; Matt 9:13" |
| our-father-quiz/q4 | Matt 6:13 | unsupported | The question is about manuscript history; 6:13 says nothing about the doxology or the manuscripts, so no verse can back the answer. | Mark this as a non-scripture (idea-text) question with no ref, or replace it with one on 6:13, e.g. 'What does the prayer ask to be delivered from?' -> 'the evil one' |
| the-least-of-these-quiz/q3 | Matt 25:37 | ambiguous | 25:37 mentions hungry and thirsty only; 'in prison' in the marked choice is in 25:39. | ref: "Matt 25:37-39" |
| this-is-my-beloved-son-quiz/q3 | Matt 4:4 | ambiguous | 4:4 shows only one answer, so 'each of the temptations' is not established; 'quoting Deuteronomy' in the explanation is not in the printed text. | ref: "Matt 4:4; 4:7; 4:10" and drop 'quoting Deuteronomy' from the explanation |
| truly-this-was-the-son-of-god-quiz/q2 | Matt 27:46 | unsupported | 27:46 gives the cry but never names Psalm 22. | ref: "Ps 22:1; Matt 27:46" |
| upon-this-rock-quiz/q4 | Matt 16:22-23 | ambiguous | 16:22-23 show Peter's rebuke ('This shall never happen to You!') but what 'this' is (suffer and die) is in 16:21, outside the ref. | ref: "Matt 16:21-23" |
| your-king-is-coming-quiz/q4 | Matt 21:9 | unsupported | 21:9 uses 'Hosanna' but never says what it means. | Mark this as a non-scripture (idea-text) question with no ref, or replace it with one 21:9 answers, e.g. 'Whom did the crowds call the Son of David?' |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| a-tax-collector-called-matthew-quiz/q4 | Mark 2:14 | supported | Mark 2:14 names Levi, but the prompt and explanation also claim Luke does, which is outside the ref. | ref: "Mark 2:14; Luke 5:27" |
| wise-men-and-a-star-quiz/q4 | Matt 2:1-12 | supported | 2:1-12 gives no number, so the answer holds, but the explanation's 'three is a later tradition from the three gifts' is not in the passage. | explanation: 'Matthew never gives a number; he names three gifts (2:11), not three men.' |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 63 questions, 0 not covered, 1 partly covered, 2 with a page that doesn't point to the answer, 12 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| but-i-tell-you-quiz/q4 | partly | yes | Page 4 mentions 'two builders, one on rock and one on sand' but never says which one was wise. | page 4: 'It ends with two builders: the wise one on rock, the foolish one on sand, ...' |
| take-courage-it-is-i-quiz/q4 | yes | no | Page 3 says only that they worshiped him; the words 'Truly You are the Son of God' are on page 5 (and in the 14:33 quote). | page: 5 |
| truly-this-was-the-son-of-god-quiz/q2 | yes | no | Page 2 gives the cry but not the psalm; page 4 says it is the first line of Psalm 22. | page: 4 |

Covered, but no page set (suggested page, so a wrong answer can send the reader back): josephs-dream-quiz/q1 (page: 1), josephs-dream-quiz/q2 (page: 2), josephs-dream-quiz/q3 (page: 2), josephs-dream-quiz/q4 (page: 6), out-of-egypt-quiz/q1 (page: 1), out-of-egypt-quiz/q2 (page: 2), out-of-egypt-quiz/q3 (page: 2), out-of-egypt-quiz/q4 (page: 2), wise-men-and-a-star-quiz/q1 (page: 1), wise-men-and-a-star-quiz/q2 (page: 2), wise-men-and-a-star-quiz/q3 (page: 2), wise-men-and-a-star-quiz/q4 (page: 4)
