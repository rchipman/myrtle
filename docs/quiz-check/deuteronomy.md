# Deuteronomy quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

162 questions: 10 need a fix, 2 small (explanation reaches past the ref), 150 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| deuteronomy-chapter-11/q2 | Deut 11:11 | ambiguous | The question asks how the land differs from Egypt, but 11:11 never mentions Egypt; the contrast is in 11:10. | ref: "Deut 11:10-11" |
| deuteronomy-chapter-19/q3 | Deut 19:19 | ambiguous | 19:19 says 'do to him as he intended to do to his brother' but never says 'he' is a lying witness; that is set up in 19:16-18. | ref: "Deut 19:18-19" |
| deuteronomy-chapter-25/q3 | Deut 25:18 | ambiguous | 25:18 says only 'they' attacked the stragglers; the Amalekites and 'on the way from Egypt' are named in 25:17. | ref: "Deut 25:17-18" |
| deuteronomy-chapter-31/q2 | Deut 31:10 | unsupported | 31:10 gives the time (every seven years, Feast of Tabernacles) but not that the law is read aloud; the reading and the explanation's 'read this law in the hearing of all Israel' are 31:11. | ref: "Deut 31:10-11" |
| hear-o-israel-quiz/q4 | Mark 12:31 | ambiguous | Mark 12:31 does not name Jesus, the question about the most important command, or the first command it is joined to (12:28-30). | ref: "Mark 12:29-31" |
| only-a-voice-quiz/q1 | Deut 4:12 | ambiguous | 4:12 says they saw no form and 'there was only a voice'; the marked choice's 'only fire and darkness' is not in the verse (darkness never appears) and clashes with 'only a voice'. | choice [2]: "No form at all; there was only a voice" |
| prophet-like-moses-quiz/q1 | Deut 18:16 | ambiguous | 18:16 gives the reason as 'so that we will not die'; 'afraid of the fire' only partly matches, and the explanation ('They feared they would die') says something different from the marked choice. | choice [2]: "They feared the voice and the great fire would kill them" |
| the-fewest-of-all-peoples-quiz/q1 | Deut 7:8 | ambiguous | 7:8 gives love and the oath as the reason He 'brought you out', not explicitly why He chose Israel; the choosing is in 7:7. | ref: "Deut 7:7-8" |
| two-mountains-quiz/q1 | Deut 27:4 | ambiguous | 27:4 mentions setting up plastered stones on Mount Ebal but not writing the law on them; the explanation's 'write on them all the words of this law' is 27:3 (and 27:8). | ref: "Deut 27:2-4" |
| two-mountains-quiz/q4 | Deut 28:64 | ambiguous | The printed 28:64 shows scattering among the nations but cannot show that this is how the curses end (they run on to 28:68). | prompt: "Where does Moses say the LORD will scatter a disobedient Israel?" |

## Small: explanation reaches past the ref

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| deuteronomy-chapter-1/q3 | Deut 1:36 | supported | Explanation's 'not one of that generation would see the good land' is 1:35, outside the ref; 1:36 gives only the Caleb exception. | ref: "Deut 1:35-36" |
| prophet-like-moses-quiz/q4 | Acts 3:12-22 | supported | Answer is clear from 3:12 and 3:22, but the explanation's 'lame man at the temple gate' (and the prompt's temple setting) come from 3:1-11, outside the ref. | ref: "Acts 3:1-2; 3:12-22" |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 60 questions, 0 not covered, 0 partly covered, 38 with a page that doesn't point to the answer, 22 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| a-king-with-a-scroll-quiz/q2 | yes | no | The answer is on page 2, not 1. The ban on gathering many horses is on page 2; page 1 only sets up the idea of a king. | page: 2 |
| a-king-with-a-scroll-quiz/q3 | yes | no | The answer is on page 2, not 1. 'or his heart will go astray' is on page 2 (and in the 17:17 quote); page 1 does not mention wives. | page: 2 |
| a-king-with-a-scroll-quiz/q4 | yes | no | The answer is on page 3, not 2. Writing out a copy of the law on taking the throne is on page 3 (and in the 17:18 quote); page 2 is about horses, wives and gold. | page: 3 |
| a-wandering-aramean-quiz/q2 | yes | no | The answer is on page 2, not 1. The opening words 'My father was a wandering Aramean' are on page 2 (and in the 26:5 quote); page 1 is the basket and the priest. | page: 2 |
| a-wandering-aramean-quiz/q3 | yes | no | The answer is on page 3, not 2. Rejoicing with the Levites and the foreigners is on page 3 (and in the 26:11 quote); page 2 is the story itself. | page: 3 |
| a-wandering-aramean-quiz/q4 | yes | no | The answer is on page 3, not 2. The third-year tithe to the Levite, foreigner, fatherless and widow is on page 3; page 2 does not mention it. | page: 3 |
| alive-here-today-quiz/q2 | yes | no | The answer is on page 2, not 1. The Sabbath reason (slaves in Egypt, brought out) is on page 2 (and in the 5:15 quote); page 1 is about the covenant with the living. | page: 2 |
| alive-here-today-quiz/q3 | yes | no | The answer is on page 2, not 1. 'their servants must be able to rest as they do' is on page 2; page 1 does not mention the Sabbath. | page: 2 |
| alive-here-today-quiz/q4 | yes | no | The answer is on page 3, not 2. The leaders asking Moses to listen for them is on page 3; page 2 is the Sabbath change. | page: 3 |
| be-strong-and-courageous-quiz/q3 | yes | no | The answer is on page 2, not 1. 'Every seventh year ... it is to be read aloud to everyone' is on page 2; page 1 is the charge to Joshua. | page: 2 |
| be-strong-and-courageous-quiz/q4 | yes | no | The answer is on page 3, not 2. The song that will speak as a witness after the people turn to other gods is on page 3; page 2 is the seventh-year reading. | page: 3 |
| choose-life-quiz/q2 | yes | no | The answer is on page 2, not 1. 'The word is very near you ... in your mouth and in your heart' is on page 2 (and in the 30:14 quote); page 1 is the return from exile. | page: 2 |
| choose-life-quiz/q3 | yes | no | The answer is on page 3, not 2. Heaven and earth as witnesses is on page 3 (and in the 30:19 quote); page 2 is the word being near. | page: 3 |
| choose-life-quiz/q4 | yes | no | The answer is on page 3, not 2. 'Choose life' is on page 3 (and in the 30:19 quote); page 2 is the word being near. | page: 3 |
| eleven-days-forty-years-quiz/q2 | yes | no | The answer is on page 2, not 1. The eleven-day journey is on page 2 (and in the 1:2 quote); page 1 does not mention it. | page: 2 |
| eleven-days-forty-years-quiz/q3 | yes | no | The answer is on page 2, not 1. 'They said the LORD hated them' is on page 2; page 1 does not mention Kadesh. | page: 2 |
| eleven-days-forty-years-quiz/q4 | yes | no | The answer is on page 3, not 2. 'carried them ... as a man carries his son' is on page 3 (and in the 1:30-31 quote); page 2 is the spies at Kadesh. | page: 3 |
| hear-o-israel-quiz/q2 | yes | no | The answer is on page 2, not 1. Talking about the words at home, on the road, at bedtime and on waking is on page 2 (and in the 6:6-7 quote); page 1 is the Shema itself. | page: 2 |
| hear-o-israel-quiz/q3 | yes | no | The answer is on page 2, not 1. Writing the words on the doorposts and gates is on page 2; page 1 does not mention it. | page: 2 |
| hear-o-israel-quiz/q4 | yes | no | The answer is on page 3, not 2. Jesus joining 'love your neighbor as yourself' is on page 3; page 2 is about teaching children. | page: 3 |
| not-by-bread-alone-quiz/q2 | yes | no | The answer is on page 2, not 1. The fear that they will say their own strength made this wealth is on page 2 (and in the 8:17-18 quote); page 1 is the manna. | page: 2 |
| not-by-bread-alone-quiz/q3 | yes | no | The answer is on page 2, not 1. 'bless God when they are full' is on page 2; page 1 does not mention it. | page: 2 |
| not-by-bread-alone-quiz/q4 | yes | no | The answer is on page 3, not 2. Jesus answering the stones-into-bread dare with the bread-alone line is on page 3 (and in the Matt 4:4 quote); page 2 is about wealth in the land. | page: 3 |
| only-a-voice-quiz/q2 | yes | no | The answer is on page 2, not 1. The rule to make no idol of any shape is on page 2; page 1 is the scene at Horeb. | page: 2 |
| only-a-voice-quiz/q3 | yes | no | The answer is on page 2, not 1. 'Nor may they bow to the sun, moon and stars' is on page 2; page 1 does not mention it. | page: 2 |
| only-a-voice-quiz/q4 | yes | no | The answer is on page 3, not 2. 'so they would know that the LORD is God and there is no other' is on page 3 (and in the 4:35 quote); page 2 is the ban on images. | page: 3 |
| open-your-hand-quiz/q2 | yes | no | The answer is on page 2, not 1. Refusing a loan because the seventh year is near, called a wicked thought, is on page 2; page 1 is the release itself. | page: 2 |
| open-your-hand-quiz/q4 | yes | no | The answer is on page 3, not 2. 'there will never cease to be poor in the land, and that is why the hand must stay open' is on page 3 (and in the 15:11 quote); page 2 is the loophole. | page: 3 |
| the-fewest-of-all-peoples-quiz/q3 | yes | no | The answer is on page 2, not 1. The warning not to say God gave them the land for being righteous is on page 2 (and in the 9:6 quote); page 1 says only that it was not their size. | page: 2 |
| the-fewest-of-all-peoples-quiz/q4 | yes | no | The answer is on page 3, not 2. Moses lying before God forty days and nights without food or water is on page 3; page 2 does not mention the tablets. | page: 3 |
| the-view-from-nebo-quiz/q2 | yes | no | The answer is on page 2, not 1. God telling Moses that was enough and not to speak of it again is on page 2; page 1 is the view from the top. | page: 2 |
| the-view-from-nebo-quiz/q3 | yes | no | The answer is on page 3, not 2. 'no one knows where the grave is' is on page 3 (and in the 34:5-6 quote); page 2 is the reason at Meribah. | page: 3 |
| the-view-from-nebo-quiz/q4 | yes | no | The answer is on page 3, not 2. 'his eyes still clear and his strength not gone' is on page 3 (and in the 34:7 quote); page 2 is the reason at Meribah. | page: 3 |
| two-mountains-quiz/q3 | yes | no | The answer is on page 2, not 1. Blessing in the city and the country is on page 2 (and in the 28:2-3 quote); page 1 is the ceremony on the two mountains. | page: 2 |
| two-mountains-quiz/q4 | yes | no | The answer is on page 3, not 2. 'scattered among all the nations' is on page 3; page 2 is the list of blessings and curses. | page: 3 |
| what-the-lord-asks-quiz/q2 | yes | no | The answer is on page 2, not 1. 'circumcise your hearts' is on page 2 (and in the 10:16 quote); page 1 is what the LORD asks. | page: 2 |
| what-the-lord-asks-quiz/q3 | yes | no | The answer is on page 3, not 2. 'they were once foreigners in Egypt' is on page 3 (and in the 10:18-19 quote); page 2 is about circumcised hearts. | page: 3 |
| what-the-lord-asks-quiz/q4 | yes | no | The answer is on page 3, not 2. 'giving him food and clothing' is on page 3 (and in the 10:18-19 quote); page 2 is about circumcised hearts. | page: 3 |

Covered, but no page set (suggested page, so a wrong answer can send the reader back): a-king-with-a-scroll-quiz/q1 (page: 1), a-wandering-aramean-quiz/q1 (page: 1), alive-here-today-quiz/q1 (page: 1), be-strong-and-courageous-quiz/q1 (page: 1), be-strong-and-courageous-quiz/q2 (page: 1), choose-life-quiz/q1 (page: 1), eleven-days-forty-years-quiz/q1 (page: 1), hear-o-israel-quiz/q1 (page: 1), not-by-bread-alone-quiz/q1 (page: 1), only-a-voice-quiz/q1 (page: 1), open-your-hand-quiz/q1 (page: 1), open-your-hand-quiz/q3 (page: 1), prophet-like-moses-quiz/q1 (page: 1), prophet-like-moses-quiz/q2 (page: 2), prophet-like-moses-quiz/q3 (page: 2), prophet-like-moses-quiz/q4 (page: 3), the-fewest-of-all-peoples-quiz/q1 (page: 1), the-fewest-of-all-peoples-quiz/q2 (page: 1), the-view-from-nebo-quiz/q1 (page: 1), two-mountains-quiz/q1 (page: 1), two-mountains-quiz/q2 (page: 1), what-the-lord-asks-quiz/q1 (page: 1)
