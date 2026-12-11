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
