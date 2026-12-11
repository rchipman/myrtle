# Quiz check by hand

Each book's quiz questions (chapter, idea and book quizzes) checked by Claude against the rubric in `scripts/validate/quiz-llm.ts`, judging each question only from the BSB text of its own ref, without the paid API run.
Findings are advice only. Nothing here edits a quiz or approves a question; decisions stay in `reports/quiz-llm/decisions.json` via `npm run quiz:decide`.

Each book has a `.md` for reading and a `.json` with one entry per question (verdict fields as in quiz-llm.ts, plus `status`: fix, small or pass, and the question's `contentHash`).

Progress: 30 of 66 books, 4272 of 6410 questions. So far 238 need a fix and 66 are small.

| Book | Status | Questions | Need a fix | Small |
|---|---|---|---|---|
| [genesis](genesis.md) | done | 222 | 11 | 4 |
| [exodus](exodus.md) | done | 173 | 8 | 7 |
| [leviticus](leviticus.md) | done | 127 | 13 | 4 |
| [numbers](numbers.md) | done | 168 | 15 | 2 |
| [deuteronomy](deuteronomy.md) | done | 162 | 10 | 2 |
| [joshua](joshua.md) | done | 136 | 14 | 0 |
| [judges](judges.md) | done | 127 | 7 | 0 |
| [ruth](ruth.md) | done | 48 | 9 | 4 |
| [1-samuel](1-samuel.md) | done | 161 | 5 | 1 |
| [2-samuel](2-samuel.md) | done | 132 | 5 | 1 |
| [1-kings](1-kings.md) | done | 129 | 6 | 0 |
| [2-kings](2-kings.md) | done | 141 | 6 | 0 |
| [1-chronicles](1-chronicles.md) | done | 151 | 2 | 0 |
| [2-chronicles](2-chronicles.md) | done | 168 | 7 | 0 |
| [ezra](ezra.md) | done | 69 | 2 | 0 |
| [nehemiah](nehemiah.md) | done | 82 | 4 | 0 |
| [esther](esther.md) | done | 73 | 5 | 0 |
| [job](job.md) | done | 181 | 10 | 0 |
| [psalms](psalms.md) | done | 519 | 36 | 4 |
| [proverbs](proverbs.md) | done | 152 | 5 | 0 |
| [ecclesiastes](ecclesiastes.md) | done | 85 | 7 | 3 |
| [song-of-songs](song-of-songs.md) | done | 59 | 4 | 2 |
| [isaiah](isaiah.md) | done | 261 | 7 | 1 |
| [jeremiah](jeremiah.md) | done | 220 | 7 | 21 |
| [lamentations](lamentations.md) | done | 45 | 10 | 0 |
| [ezekiel](ezekiel.md) | done | 208 | 7 | 5 |
| [daniel](daniel.md) | done | 88 | 2 | 2 |
| [hosea](hosea.md) | done | 81 | 2 | 1 |
| [joel](joel.md) | done | 41 | 1 | 2 |
| [amos](amos.md) | done | 63 | 11 | 0 |
| obadiah | not started | 22 | | |
| jonah | not started | 32 | | |
| micah | not started | 53 | | |
| nahum | not started | 33 | | |
| habakkuk | not started | 37 | | |
| zephaniah | not started | 33 | | |
| haggai | not started | 25 | | |
| zechariah | not started | 89 | | |
| malachi | not started | 36 | | |
| matthew | not started | 147 | | |
| mark | not started | 121 | | |
| luke | not started | 136 | | |
| john | not started | 127 | | |
| acts | not started | 152 | | |
| romans | not started | 123 | | |
| 1-corinthians | not started | 108 | | |
| 2-corinthians | not started | 95 | | |
| galatians | not started | 54 | | |
| ephesians | not started | 54 | | |
| philippians | not started | 37 | | |
| colossians | not started | 36 | | |
| 1-thessalonians | not started | 39 | | |
| 2-thessalonians | not started | 27 | | |
| 1-timothy | not started | 42 | | |
| 2-timothy | not started | 30 | | |
| titus | not started | 27 | | |
| philemon | not started | 15 | | |
| hebrews | not started | 87 | | |
| james | not started | 46 | | |
| 1-peter | not started | 46 | | |
| 2-peter | not started | 29 | | |
| 1-john | not started | 39 | | |
| 2-john | not started | 12 | | |
| 3-john | not started | 12 | | |
| jude | not started | 15 | | |
| revelation | not started | 122 | | |

## Other quizzes (after the 66 books)

Path quizzes are not separate: each path session lists idea quizzes from the books above, so they are covered there. The paid checker in quiz-llm.ts covers only the book quizzes, so these are not part of the count above either.

| Set | Status | Questions |
|---|---|---|
| Beyond quizzes (11 quizzes; some questions have no Bible ref) | not started | 33 |
| Deep dive: abraham | not started | 20 |
