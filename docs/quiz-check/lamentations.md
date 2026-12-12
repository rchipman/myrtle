# Lamentations quiz check

Checked 2026-12-11 by hand against the quiz-llm.ts rubric: each question judged only from the BSB text of its own ref. Advice only; approval stays with `npm run quiz:decide`.

45 questions: 10 need a fix, 0 small (explanation reaches past the ref), 35 pass.

## Needs a fix

| Question | Ref | Verdict | Issue | Suggested fix |
|---|---|---|---|---|
| lamentations-chapter-1/q2 | Lam 1:2 | ambiguous | In 1:2 the 'lovers' only fail to comfort her; it is her 'friends' who betray her and become enemies. The prompt attributes the friends' action to the lovers. | Prompt: "What have the city's friends done?" (or keep 'lovers' and make the answer 'None of them comforts her'). |
| an-alphabet-of-tears-quiz/q1 | Lam 3:1 | unsupported | 3:1 says nothing about verse counts, Hebrew letters or a three-line acrostic; the explanation just quotes 3:1 and does not explain the answer. | Replace with a passage-based question (e.g. 'What has the man seen under the rod of God's wrath?' - Affliction), or move the acrostic fact into explanation/intro text rather than a passage-checked question. |
| an-alphabet-of-tears-quiz/q2 | Lam 5:1 | unsupported | 5:1 does not mention line counts or the alphabet; nothing in the printed verse identifies chapter 5 as the non-acrostic chapter. | Replace with a passage-based question (e.g. 'What does the poet ask the LORD to remember and see in 5:1?' - What has happened to us; our disgrace), or carry the structure fact in the explanation only. |
| an-alphabet-of-tears-quiz/q3 | Lam 2:16 | unsupported | 2:16 mentions open mouths but says nothing about rabbis, the letters pe and ayin, or their order. | Ask from the verse instead (e.g. 'What do the enemies say in 2:16?' - 'We have swallowed her up'), or put the rabbinic explanation in the explanation text of a passage-based question. |
| an-alphabet-of-tears-quiz/q4 | Lam 1:22 | unsupported | 1:22 does not define the qinah meter; the English verse cannot show a three-beat/two-beat pattern. | Replace with a passage-based question (e.g. 'Why is the speaker's heart faint in 1:22?' - Her groans are many), or keep the qinah fact in explanation/intro text only. |
| how-lonely-lies-the-city-quiz/q1 | Lam 1:1 | unsupported | 1:1 begins 'How lonely...' in English but never mentions the Hebrew word eikhah or its meaning. | Ask 'What is the first word of Lamentations in this translation?' or 'How is the city described in 1:1?' (Lonely); mention eikhah in the explanation only. |
| how-lonely-lies-the-city-quiz/q4 | Lam 1:1 | unsupported | 1:1 says nothing about Jewish liturgical use or Tisha B'Av; the explanation just quotes 1:1. | Replace with a passage-based question (e.g. 'What has the princess of the provinces become in 1:1?' - A slave), or move the Tisha B'Av fact to explanation/intro text. |
| is-this-nothing-to-you-quiz/q4 | Lam 1:12 | unsupported | 1:12 does not mention any oratorio or composer; Handel's Messiah cannot be established from the verse. | Replace with a passage-based question (e.g. 'On what day did the LORD make the city suffer, according to 1:12?' - The day of His fierce anger), or keep the Messiah link in the explanation only. |
| new-every-morning-quiz/q4 | Lam 3:23 | unsupported | 3:23 contains the words 'great is Your faithfulness' but says nothing about a hymn taking its title from it. | Ask 'What does the poet say is great in 3:23?' (Your faithfulness), and mention the hymn in the explanation. |
| restore-us-to-yourself-quiz/q4 | Lam 5:21 | unsupported | 5:21 is a prayer for restoration; it says nothing about synagogue reading practice or repeating it after 5:22. | Replace with a passage-based question (e.g. 'What do the people ask the LORD to renew in 5:21?' - Our days as of old), or carry the synagogue practice in the explanation only. |

## Idea coverage

Idea-quiz questions checked against their own idea's text and quotes (could a reader of the idea answer it?): 30 questions, 0 not covered, 1 partly covered, 0 with a page that doesn't point to the answer, 0 with no page set.

| Question | Covered | Page ok | Issue | Suggested fix |
|---|---|---|---|---|
| restore-us-to-yourself-quiz/q1 | partly | yes | Page 1 says 'water bought for money' but never mentions wood, so the marked answer 'Their water and wood' is only half stated. | change page 1 to read 'water and wood bought for money', or reword the question to ask only what they must buy to drink (answer: water) |
