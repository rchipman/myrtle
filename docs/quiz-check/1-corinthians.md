# 1 Corinthians quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

108 questions: 23 need a fix, 3 small (explanation reaches past the ref), 82 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| 1-corinthians-chapter-1/q3 | 1Cor 1:16 | ambiguous | 1:16 gives Stephanas' household, but the prompt's 'besides Crispus and Gaius' rests on 1:14, which is not printed. | ref: "1Cor 1:14-16" |
| 1-corinthians-chapter-15/q1 | 1Cor 15:9 | ambiguous | 15:9 gives 'the least of the apostles', but the prompt's 'the last to see the risen Christ' rests on 15:8, which is not printed. | ref: "1Cor 15:8-9" |
| 1-corinthians-chapter-15/q3 | 1Cor 15:45 | ambiguous | 15:45 contrasts the first man Adam with 'the last Adam' but never names Christ, so the passage alone does not identify him. | ref: "1Cor 15:21-22; 15:45" |
| a-little-leaven-quiz/q4 | 1Cor 5:10-11 | ambiguous | 5:10-11 show whom Paul meant, but the 'earlier letter' in the prompt is 5:9, which is not printed. | ref: "1Cor 5:9-11" |
| because-of-the-angels-quiz/q4 | 1Cor 11:5 | unsupported | 11:5 says nothing about Catholic church law or 1983 (or the 1917 Code in the explanation); this is a church-history fact from idea page 5. | Replace with a passage question (e.g. 11:15: 'What does Paul say long hair is given to a woman as?'), or mark the question as idea-only so it skips the scripture check. |
| death-swallowed-up-quiz/q4 | 1Cor 15:52 | unsupported | 15:52 mentions the trumpet but nothing about Handel or Messiah; this is a music-history fact from idea page 5. | Replace with a passage question (e.g. 15:54: 'Death has been swallowed up in what?'), or mark the question as idea-only. |
| i-follow-paul-quiz/q4 | 1Cor 1:10 | unsupported | 1:10 appeals for unity but says nothing about 1 Clement or AD 96; this is a church-history fact from idea page 5. | Replace with a passage question (e.g. 1:10: 'What does Paul appeal for? That there be no divisions'), or mark the question as idea-only. |
| love-builds-up-quiz/q4 | 1Cor 10:25 | unsupported | 10:25 says 'meat market' but never gives the word macellum or its Latin origin; the explanation's claim is not in the passage. | Replace with a passage question, or mark the question as idea-only. |
| love-is-patient-quiz/q2 | 1Cor 13:5 | ambiguous | 13:5 shows love keeps no account of wrongs, but the other choices (rejoice in truth, bear and hope all things) come from 13:6-7, which is not printed, so they cannot be ruled out as things love does not do. | ref: "1Cor 13:4-7" |
| love-is-patient-quiz/q4 | 1Cor 13:13 | unsupported | 13:13 in the BSB says 'love'; nothing printed mentions the KJV, 'charity' or Latin caritas. | Replace with a passage question (e.g. 13:13: 'Which is the greatest of the three?'), or mark the question as idea-only. |
| married-or-single-quiz/q3 | 1Cor 7:7 | ambiguous | 7:7 says each has 'his own gift from God; one has this gift, another has that' but never names marriage and singleness as the gifts. | ref: "1Cor 7:7-9" |
| one-body-many-parts-quiz/q4 | 1Cor 12:28 | unsupported | 12:28 lists roles but nothing printed mentions Romans 12 or Ephesians 4. | Replace with a passage question (e.g. 12:28: 'Whom does Paul list second? Prophets'), or mark the question as idea-only. |
| run-to-win-quiz/q2 | 1Cor 9:24 | unsupported | 9:24 speaks of a race but never names the Isthmian Games or their location near Corinth. | prompt: 'In 9:24, how many runners receive the prize? Only one', or mark the question as idea-only. |
| run-to-win-quiz/q4 | 1Cor 9:25 | unsupported | 9:25 says only 'a crown that is perishable'; celery or pine wreaths are not in the passage. | prompt: 'What kind of crown does Paul say athletes compete for? A perishable one', or mark the question as idea-only. |
| stand-firm-quiz/q1 | 1Cor 16:3 | ambiguous | 16:3 says the gift goes to Jerusalem but does not say it is for the poor (or for believers); 16:1 calls it a collection 'for the saints'. | ref: "1Cor 16:1-3" and choice: 'The believers in Jerusalem' |
| stand-firm-quiz/q3 | 1Cor 16:22 | ambiguous | 16:22 in the BSB reads 'Come, O Lord!' but the word 'Maranatha' and its Aramaic origin do not appear in the printed text. | prompt: 'What short prayer does Paul write near the end of the letter?' with answer 'Come, O Lord!' |
| stand-firm-quiz/q4 | 1Cor 5:9 | ambiguous | 5:9 shows Paul wrote an earlier letter, but nothing printed says it has not survived. | choice: 'He had written them an earlier letter' |
| the-lords-supper-quiz/q4 | 1Cor 11:24 | unsupported | 11:24 gives Jesus' words but nothing about Zwingli, Baptists or memorial views. | Replace with a passage question (e.g. 11:24: 'What did Jesus say to do in remembrance of him?'), or mark the question as idea-only. |
| the-message-of-the-cross-quiz/q4 | 1Cor 1:23 | unsupported | 1:23 says Christ crucified is foolishness to Gentiles but nothing about the Alexamenos graffito. | Replace with a passage question, or mark the question as idea-only. |
| tongues-and-prophecy-quiz/q3 | 1Cor 11:5 | ambiguous | 11:5 shows women praying and prophesying, but 14:34-35, the other half of the tension, is not printed. | ref: "1Cor 11:5; 14:34-35" |
| tongues-and-prophecy-quiz/q4 | 1Cor 14:39 | unsupported | 14:39 says not to forbid tongues but nothing about Azusa Street, 1906 or Pentecostals. | Replace with a passage question (e.g. 14:39: 'What does Paul say not to forbid?'), or mark the question as idea-only. |
| you-were-washed-quiz/q1 | 1Cor 6:11 | ambiguous | 6:11 has 'And that is what some of you were', but the list of wrongdoers it follows is 6:9-10, which is not printed. | ref: "1Cor 6:9-11" |
| you-were-washed-quiz/q4 | 1Cor 6:9 | unsupported | 6:9 is printed in English; the Greek word arsenokoitai and its first attestation are not in the passage. | Replace with a passage question, or mark the question as idea-only. |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| 1-corinthians-chapter-9/q1 | 1Cor 9:9 | supported | Answer is in 9:9, but the explanation's 'to show workers deserve support' is the point of 9:10-11, outside the ref. | ref: "1Cor 9:9-11" |
| 1-corinthians-chapter-10/q2 | 1Cor 10:26 | supported | 10:26 gives the words, but nothing printed says it is a psalm; the explanation's 'Psalm 24:1' is outside the passage. | prompt: 'Finish the verse Paul quotes: ...' and explanation: quote 10:26, or add ref "Ps 24:1" |
| a-little-leaven-quiz/q1 | 1Cor 5:13 | supported | 5:13 backs expelling the man, but the explanation's 'Paul hopes the man will still be saved' is 5:5, outside the ref. | ref: "1Cor 5:1-5; 5:13" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 60 questions, 0 not covered, 1 partly covered, 0 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| run-to-win-quiz/q1 | partly | yes | Page 1 says he refused pay 'so no one could say he preached for money'; it never says he did it so nothing would hinder the gospel, which is the marked answer. | add to page 1: 'He would put up with anything rather than get in the way of the gospel.' |
