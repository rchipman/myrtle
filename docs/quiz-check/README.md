# Quiz check by hand

Each book's quiz questions (chapter, idea and book quizzes) checked by Claude against the rubric in `scripts/validate/quiz-llm.ts`, judging each question only from the BSB text of its own ref, without the paid API run.
Findings are advice only. Nothing here edits a quiz or approves a question; decisions stay in `reports/quiz-llm/decisions.json` via `npm run quiz:decide`.

Each book has a `.md` for reading and a `.json` with one entry per question (verdict fields as in quiz-llm.ts, plus `status`: fix, small or pass, and the question's `contentHash`).

Progress: 66 of 66 books, 6410 of 6410 questions. So far 382 need a fix and 92 are small.

Idea coverage (could a reader who read the key idea answer its quiz, from the idea's own text and quotes; and does each question's page point to the answer): checked for 66 of 66 books. Chapter and book review quizzes are checked against the passage only.

| Book | Status | Questions | Need a fix | Small | Idea coverage |
|---|---|---|---|---|---|
| [genesis](genesis.md) | done | 222 | 11 | 4 | 0 not, 2 partly, 0 wrong page, 64 no page |
| [exodus](exodus.md) | done | 173 | 8 | 7 | 1 not, 2 partly, 4 wrong page, 8 no page |
| [leviticus](leviticus.md) | done | 127 | 13 | 4 | 0 not, 0 partly, 11 wrong page, 4 no page |
| [numbers](numbers.md) | done | 168 | 15 | 2 | 0 not, 0 partly, 39 wrong page, 21 no page |
| [deuteronomy](deuteronomy.md) | done | 162 | 10 | 2 | 0 not, 0 partly, 38 wrong page, 22 no page |
| [joshua](joshua.md) | done | 136 | 14 | 0 | 0 not, 0 partly, 1 wrong page |
| [judges](judges.md) | done | 127 | 7 | 0 | 0 not, 1 partly, 1 wrong page |
| [ruth](ruth.md) | done | 48 | 9 | 4 | 0 not, 1 partly, 1 wrong page |
| [1-samuel](1-samuel.md) | done | 161 | 5 | 1 | 0 not, 1 partly, 2 wrong page |
| [2-samuel](2-samuel.md) | done | 132 | 5 | 1 | 0 not, 0 partly, 42 wrong page, 18 no page |
| [1-kings](1-kings.md) | done | 129 | 6 | 0 | 0 not, 2 partly, 2 wrong page, 3 no page |
| [2-kings](2-kings.md) | done | 141 | 6 | 0 | 0 not, 1 partly, 1 wrong page |
| [1-chronicles](1-chronicles.md) | done | 151 | 2 | 0 | 1 not, 0 partly, 2 wrong page |
| [2-chronicles](2-chronicles.md) | done | 168 | 7 | 0 | 0 not, 2 partly, 0 wrong page |
| [ezra](ezra.md) | done | 69 | 2 | 0 | 0 not, 0 partly, 1 wrong page |
| [nehemiah](nehemiah.md) | done | 82 | 4 | 0 | 0 not, 1 partly, 0 wrong page |
| [esther](esther.md) | done | 73 | 5 | 0 | 0 not, 0 partly, 1 wrong page |
| [job](job.md) | done | 181 | 10 | 0 | 0 not, 1 partly, 3 wrong page |
| [psalms](psalms.md) | done | 519 | 36 | 4 | 2 not, 1 partly, 6 wrong page, 8 no page |
| [proverbs](proverbs.md) | done | 152 | 5 | 0 | 0 not, 0 partly, 2 wrong page |
| [ecclesiastes](ecclesiastes.md) | done | 85 | 7 | 3 | 0 not, 0 partly, 1 wrong page |
| [song-of-songs](song-of-songs.md) | done | 59 | 4 | 2 | 1 not, 0 partly, 0 wrong page |
| [isaiah](isaiah.md) | done | 261 | 7 | 1 | 0 not, 2 partly, 0 wrong page |
| [jeremiah](jeremiah.md) | done | 220 | 7 | 21 | 0 not, 1 partly, 1 wrong page, 4 no page |
| [lamentations](lamentations.md) | done | 45 | 10 | 0 | 0 not, 1 partly, 0 wrong page |
| [ezekiel](ezekiel.md) | done | 208 | 7 | 5 | 0 not, 1 partly, 3 wrong page |
| [daniel](daniel.md) | done | 88 | 2 | 2 | 1 not, 0 partly, 1 wrong page, 4 no page |
| [hosea](hosea.md) | done | 81 | 2 | 1 | 0 not, 0 partly, 2 wrong page |
| [joel](joel.md) | done | 41 | 1 | 2 | 0 not, 0 partly, 0 wrong page |
| [amos](amos.md) | done | 63 | 11 | 0 | 0 not, 0 partly, 0 wrong page |
| [obadiah](obadiah.md) | done | 22 | 0 | 0 | 0 not, 0 partly, 0 wrong page |
| [jonah](jonah.md) | done | 32 | 3 | 0 | 0 not, 0 partly, 0 wrong page, 20 no page |
| [micah](micah.md) | done | 53 | 3 | 0 | 0 not, 0 partly, 1 wrong page |
| [nahum](nahum.md) | done | 33 | 0 | 0 | 0 not, 0 partly, 0 wrong page |
| [habakkuk](habakkuk.md) | done | 37 | 3 | 0 | 0 not, 0 partly, 0 wrong page |
| [zephaniah](zephaniah.md) | done | 33 | 0 | 5 | 0 not, 0 partly, 1 wrong page |
| [haggai](haggai.md) | done | 25 | 1 | 2 | 0 not, 0 partly, 0 wrong page |
| [zechariah](zechariah.md) | done | 89 | 2 | 1 | 0 not, 0 partly, 0 wrong page, 47 no page |
| [malachi](malachi.md) | done | 36 | 4 | 0 | 0 not, 1 partly, 0 wrong page |
| [matthew](matthew.md) | done | 147 | 11 | 2 | 0 not, 1 partly, 2 wrong page, 12 no page |
| [mark](mark.md) | done | 121 | 1 | 0 | 0 not, 1 partly, 0 wrong page, 65 no page |
| [luke](luke.md) | done | 136 | 1 | 2 | 0 not, 0 partly, 0 wrong page, 32 no page |
| [john](john.md) | done | 127 | 12 | 1 | 0 not, 0 partly, 0 wrong page, 4 no page |
| [acts](acts.md) | done | 152 | 1 | 0 | 1 not, 0 partly, 1 wrong page |
| [romans](romans.md) | done | 123 | 3 | 7 | 0 not, 1 partly, 0 wrong page, 67 no page |
| [1-corinthians](1-corinthians.md) | done | 108 | 23 | 3 | 0 not, 1 partly, 0 wrong page |
| [2-corinthians](2-corinthians.md) | done | 95 | 15 | 0 | 0 not, 0 partly, 1 wrong page |
| [galatians](galatians.md) | done | 54 | 5 | 0 | 1 not, 1 partly, 1 wrong page |
| [ephesians](ephesians.md) | done | 54 | 7 | 0 | 0 not, 1 partly, 0 wrong page |
| [philippians](philippians.md) | done | 37 | 0 | 0 | 0 not, 0 partly, 0 wrong page |
| [colossians](colossians.md) | done | 36 | 2 | 2 | 0 not, 0 partly, 0 wrong page |
| [1-thessalonians](1-thessalonians.md) | done | 39 | 2 | 0 | 0 not, 0 partly, 0 wrong page |
| [2-thessalonians](2-thessalonians.md) | done | 27 | 5 | 0 | 0 not, 0 partly, 0 wrong page |
| [1-timothy](1-timothy.md) | done | 42 | 2 | 0 | 0 not, 0 partly, 7 wrong page |
| [2-timothy](2-timothy.md) | done | 30 | 2 | 0 | 0 not, 1 partly, 6 wrong page |
| [titus](titus.md) | done | 27 | 1 | 0 | 0 not, 0 partly, 0 wrong page |
| [philemon](philemon.md) | done | 15 | 3 | 0 | 0 not, 0 partly, 0 wrong page |
| [hebrews](hebrews.md) | done | 87 | 15 | 0 | 0 not, 1 partly, 0 wrong page |
| [james](james.md) | done | 46 | 3 | 0 | 0 not, 0 partly, 0 wrong page |
| [1-peter](1-peter.md) | done | 46 | 1 | 0 | 1 not, 0 partly, 2 wrong page |
| [2-peter](2-peter.md) | done | 29 | 4 | 0 | 0 not, 0 partly, 0 wrong page |
| [1-john](1-john.md) | done | 39 | 2 | 0 | 0 not, 0 partly, 0 wrong page |
| [2-john](2-john.md) | done | 12 | 0 | 0 | 0 not, 0 partly, 0 wrong page |
| [3-john](3-john.md) | done | 12 | 1 | 0 | 0 not, 0 partly, 0 wrong page |
| [jude](jude.md) | done | 15 | 0 | 1 | 0 not, 0 partly, 2 wrong page |
| [revelation](revelation.md) | done | 122 | 6 | 0 | 0 not, 0 partly, 6 wrong page |

## Other quizzes (after the 66 books)

Path quizzes are not separate: each path session lists idea quizzes from the books above, so they are covered there. The paid checker in quiz-llm.ts covers only the book quizzes, so these are not part of the count above either.

| Set | Status | Questions |
|---|---|---|
| Beyond quizzes (11 quizzes; some questions have no Bible ref) | not started | 33 |
| Deep dive: abraham | not started | 20 |
