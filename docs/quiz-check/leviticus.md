# Leviticus quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

127 questions: 13 need a fix, 4 small (explanation reaches past the ref), 110 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| leviticus-chapter-4/q3 | Lev 4:28-32 | ambiguous | 4:28-32 give the female goat or lamb, but never say who 'he' is; 'one of the common people' is 4:27, and the choices hinge on which class is bringing the offering. | ref: "Lev 4:27-32" |
| leviticus-chapter-9/q1 | Lev 9:1 | unsupported | 9:1 only says Moses summoned Aaron, his sons and the elders on the eighth day; it does not say Aaron began offering sacrifices that day. | ref: "Lev 9:1-2; 9:8", or reword prompt: 'On which day did Moses summon Aaron, his sons and the elders?' |
| leviticus-chapter-16/q2 | Lev 16:21-22 | ambiguous | Casting lots and the goat 'for Azazel/scapegoat' are 16:8-10, not printed; 16:21-22 say only 'the live goat' and 'he', yet the explanation names Aaron. Distractor 'set free in a field' is close to 'release it into the wilderness' (16:22). | ref: "Lev 16:8-10; 16:21-22"; change choice [3] to 'It is kept in the camp' |
| leviticus-chapter-17/q2 | Lev 17:11 | ambiguous | 17:11 gives 'the life of the flesh is in the blood' as the reason blood makes atonement; the ban on eating blood that the prompt asks about is in 17:10 and 17:12, not printed. | ref: "Lev 17:10-12" |
| leviticus-chapter-21/q2 | Lev 21:13-14 | ambiguous | 21:13-14 say only 'he'; that this is the high priest is 21:10, not printed, and the widow distractor depends on knowing it is the high priest rather than an ordinary priest. | ref: "Lev 21:10; 21:13-14" |
| leviticus-chapter-21/q3 | Lev 21:22 | ambiguous | 21:22 says only that 'he' may eat the holy food; the physical defect and the ban on approaching the altar or veil (which rule out the distractors) are 21:21 and 21:23. | ref: "Lev 21:21-23" |
| leviticus-chapter-22/q1 | Lev 22:10 | ambiguous | 22:10 bars anyone outside the priest's family, a guest or hired hand; from that alone a slave could also be 'outside the family'. The slave and daughter exceptions are 22:11-13, not printed. | ref: "Lev 22:10-13" |
| appointed-feasts-quiz/q1 | Lev 23:3 | ambiguous | 23:3 describes the Sabbath but nothing printed shows it comes first in the chapter or before the yearly feasts, as the prompt and explanation claim. | ref: "Lev 23:1-5" |
| appointed-feasts-quiz/q4 | Acts 2:1-4 | ambiguous | Acts 2:1 names Pentecost, but the marked choice's 'the Feast of Weeks' is not in the printed verses. | Change choice [2] to 'Pentecost' |
| day-of-atonement-quiz/q1 | Lev 16:34 | ambiguous | 16:34 says atonement is made once a year, but says nothing about the high priest entering the Most Holy Place. | Reword prompt: 'How often was atonement made for the Israelites?', or ref: "Lev 16:2; 16:34" |
| day-of-atonement-quiz/q4 | Lev 16:8-10 | ambiguous | 16:8-10 call the goat the scapegoat, but the passage says nothing about the English word coming from it, and the explanation's claim about other Bibles saying Azazel is not in the passage. | Reword prompt: 'What does this passage call the goat sent into the wilderness?'; explanation: 'The goat chosen by lot is called the scapegoat (16:8, 16:10).' |
| life-in-the-blood-quiz/q2 | Lev 17:11 | ambiguous | 17:11 gives the life-in-the-blood reason for atonement; the ban on eating blood the prompt asks about is 17:10 and 17:12, not printed. | ref: "Lev 17:10-12" |
| love-your-neighbor-quiz/q1 | Lev 19:18 | ambiguous | 19:18 gives the command, but the passage cannot show which book it 'first' comes from; that relies on outside knowledge (Matthew also quotes it). | Reword prompt: 'Which book records God's command in 19:18 to love your neighbor as yourself?' or ask what 19:18 forbids (revenge, a grudge). |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| leviticus-chapter-27/q1 | Lev 27:2 | supported | 27:2 mentions only vows involving the value of persons; the explanation's animals, houses and fields are from later verses (27:9, 27:14, 27:16). | ref: "Lev 27:2; 27:9; 27:14; 27:16", or explanation: 'The chapter deals with special vows to the LORD, such as the value of persons.' |
| offerings-within-reach-quiz/q3 | Luke 2:24 | supported | Luke 2:24 gives the offering, but presenting Jesus is 2:22 and the explanation's 'the offering Leviticus allows for those who cannot afford a lamb' is Lev 12:8, neither printed. | ref: "Luke 2:22-24; Lev 12:8" |
| outside-the-camp-quiz/q3 | Lev 14:7 | supported | Explanation's 'the priest dipped the live bird in the blood' is 14:6, outside the ref (14:7 only says it is released). | ref: "Lev 14:6-7" |
| strange-fire-quiz/q3 | Lev 10:9 | supported | Explanation says God told Aaron; that the LORD spoke to Aaron is 10:8, outside the ref. | ref: "Lev 10:8-9" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 46 questions, 0 not covered, 0 partly covered, 11 with a page that doesn't point to the answer, 4 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| appointed-feasts-quiz/q2 | yes | no | The seven days in booths is on page 3 (also page 4), not page 2. Page 2 only lists the fall feasts. | page: 3 |
| appointed-feasts-quiz/q3 | yes | no | The reason for the booths (to remember God housed them in booths after Egypt) is on page 3 and in the Lev 23:43 quote, not page 2. | page: 3 |
| appointed-feasts-quiz/q4 | yes | no | The Spirit poured out at Pentecost, the Feast of Weeks, is on page 5, not page 1. | page: 5 |
| be-holy-quiz/q2 | yes | no | Leaving the edges of the field for the poor and the foreigner is on page 2, not page 1. | page: 2 |
| clean-and-unclean-quiz/q4 | yes | no | Mark saying Jesus declared all foods clean is on page 6, not page 3. | page: 6 |
| life-in-the-blood-quiz/q2 | yes | no | The reason (the life is in the blood) is on page 3 and in the Lev 17:11 quote, not page 1. Page 1 is about bringing sacrifices to the tent. | page: 3 |
| making-it-right-quiz/q3 | yes | no | Jesus' teaching to be reconciled first, then offer the gift, is on page 4 and in the Matt 5:23-24 quote. Page 3 only states the principle from Leviticus. | page: 4 |
| offerings-within-reach-quiz/q1 | yes | no | Laying a hand on the animal's head is on page 2 (and the Lev 1:4 quote), not page 1. | page: 2 |
| offerings-within-reach-quiz/q2 | yes | no | Two turtledoves or two young pigeons for someone who cannot afford a lamb is on page 3 (and the Lev 5:7 quote), not page 1. | page: 3 |
| offerings-within-reach-quiz/q3 | yes | no | Mary and Joseph's offering at the temple is on page 5, not page 1. | page: 5 |
| outside-the-camp-quiz/q4 | yes | no | Jesus touching and healing the man is on page 5 (and the Mark 1:41 quote), not page 3. Page 3 is about the healed person returning to the camp. | page: 5 |

Covered, but no page set (suggested page, so a wrong answer can send the reader back): day-of-atonement-quiz/q1 (page: 1), day-of-atonement-quiz/q2 (page: 2), day-of-atonement-quiz/q3 (page: 3), day-of-atonement-quiz/q4 (page: 4)
