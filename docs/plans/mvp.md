# Myrtle MVP: the first public version

Rob, 2026-12-06:

> "assume all content you are producing will be in the first version... I
> will review but I won't review everything quickly... it will be hopefully
> others' feedback as well that will help shape things once we have an MVP."

> "my MVP is all the books of the bible 66 key ideas decks and bible chapter
> quizzes with awards, paths for 10 people, 5 places, 5 concepts, 5
> artifacts, the map has 100-150 locations and or journeys, glossary is fully
> baked, and 10-15 paths, and the beyond section has an additional 5-8 paths"

> "oh and deep dives for the top 10 most important people, events, concepts,
> or locations"

The MVP ships with its drafts showing (`SHOW_DRAFTS`), with the AI note on
every page and with /report. Nothing waits on a sign-off. Rob reviews as he
reads, readers send feedback, and anything iffy gets discussed and revised.

## The MVP

The last column is a snapshot from 2026-12-06 and is not kept up. The live
counts are on /tfl/status, Roadmap, "MVP goals, counted" (src/lib/content/mvp-status.ts),
and every open goal has an item in status.yaml in working order (2026-12-14).

| # | What | Done when | As of 2026-12-06 |
| --- | --- | --- | --- |
| 1 | **Key-idea decks for all 66 books** | Every book has an opened book and a deck of key ideas (cards, quotes, claims, an idea quiz each, a book review). Short books get 3 to 6 ideas; long ones get 12 to 17. | 66 full (Genesis, Exodus, Leviticus, Numbers, Deuteronomy, Joshua, Judges, Ruth, 1 Samuel, 2 Samuel, 1 Kings, 2 Kings, 1 Chronicles, 2 Chronicles, Ezra, Nehemiah, Esther, Job, Psalms, Proverbs, Ecclesiastes, Song of Songs, Isaiah, Jeremiah, Lamentations, Ezekiel, Daniel, Hosea, Joel, Amos, Obadiah, Jonah, Micah, Nahum, Habakkuk, Zephaniah, Haggai, Zechariah, Malachi, Matthew, Mark, Luke, John, Acts, Romans, 1 Corinthians, 2 Corinthians, Galatians, Ephesians, Philippians, Colossians, 1 Thessalonians, 2 Thessalonians, 1 Timothy, 2 Timothy, Titus, Philemon, Hebrews, James, 1 Peter, 2 Peter, 1 John, 2 John, 3 John, Jude, Revelation) |
| 2 | **Chapter quizzes for every chapter, with awards** | 1,189 chapter quizzes of 3 questions each, which also feed each book's test. Awards for finishing a book's chapters, a testament and the whole Bible. | Every chapter of the 66 books in row 1, most recently Revelation's 22 (1,189 of 1,189) |
| 3 | **Entity paths: 10 people, 5 places, 5 concepts, 5 artifacts** | 25 short paths, each following one person, place, idea or object through the Bible. Suggested picks are below. Rob, 2026-12-16: one hero, place or thing per path, followed through its story in 5 to 10 stops; outlines first, checked against the other paths so the content isn't redundant (docs/plans/entity-path-outlines.md). Concepts (covenant, sabbath) wait for later. The first five, Rob's pick of nine outlines: Elijah, Peter, the ark of the covenant, Bethel and the Jordan (kind `entity`, their own section on /paths). | 8 written (Abraham, Elijah, Joseph, Peter, Bethel, Jerusalem, the Jordan, the ark); the next 12 outlined 2026-12-27 |
| 4 | **Map with 100 to 150 locations and journeys** | That many places drawn on the Atlas with certainty, plus journeys. | 224 written places, 15 journeys (910 located names imported) |
| 5 | **Glossary fully baked** | Every person, place, object and concept the content tags has an entry with a summary, pronunciation, original name and a sourced claim, and none is a stub. | 103 entities, 21 words |
| 6 | **10 to 15 paths** | Story and topic paths: The Whole Story from Genesis to Revelation, plus others. Each stop has one AI sketch with an openly licensed (Commons) art swap (Rob, 2026-12-09). | 4 (The Whole Story with 16 sessions, The Christmas Story, Jesus in the Old Testament, The Exodus) |
| 7 | **Beyond: 5 to 8 more paths** | Besides How We Got the Bible. Plus the books outside the 66, told as history rather than hydrated like the books: the Apocrypha (Tobit, Judith, Maccabees, Wisdom, Sirach, Baruch and the rest), the Pseudepigrapha (1 Enoch, Jubilees) and the New Testament apocrypha (the Gospel of Thomas and others): what each is, when it was written, who kept it and why it was left in or out (Rob, 2026-12-09). Also in Beyond: **Where scholars disagree**, an overview and a page per debate, each side at its strongest and no winner named, linked from the "Did you know?" notes with "Learn more" (Rob, 2026-12-09: "Could be part of the beyond content"). The 5 text debates the notes flag come first, then 5 more. See docs/plans/debates.md. Also in Beyond: **The original languages**, a page on the Hebrew, Aramaic and Greek behind the text: what they are, how translators decide (word for word or thought for thought, which manuscripts), why scholars learn them, and passages where the original changes how a verse can be read (Rob, 2026-12-09). See docs/plans/debates.md. | 1 (eras I and II) |
| 8 | **Deep dives for the top 10** | A deep dive each for the 10 most important people, events, concepts or places. | 1 |

| 9 | **Explorer and Scholar modes, the Journal** | Explorer (the default: nothing locked, progress by views) and Scholar (today's rules), switchable anytime. Bookmarks, notes and verse highlights with reflections, opened in modals and kept in a Journal. Awards can be shared. See docs/plans/modes-and-journal.md. | 0 |
| 10 | **Worlds: daily life in three eras** | The World of Jesus and the Apostles, of Daniel and Esther, and of Moses: about 12 to 16 rooms each (culture, buildings, music, games, clothing, work, government, social issues), each with a picture, sourced claims and the verses where it shows up. See docs/plans/worlds.md. | 0 |
| 11 | **The world around the story** | World events outside the Bible (content/world-events.json), sourced, in the date card ("Around the same time"), on the Atlas ("Elsewhere in the world") and in each World. Plus approximate empire borders on the Atlas by era. Rob, 2026-12-07: "the goal as always is to help ground the biblical story and its date in the real history of the world". | 70 events, 3000 BC to AD 1610, each with a picture; era borders on the Atlas (Cliopatria, 9 eras), a place's "Who ruled here", and the powers an event names outlined while it is hovered or open; era powers tinted with hover cards; a card per power (content/powers.json, drafts), opened from the map or any card naming it. Next: more world events, the cards reviewed |
| 12 | **Real faces where we know them** | Every AI sketch of a person whose likeness survives (Roman emperors, Herod Agrippa I, Antiochus IV, the Reformers and others) has features drawn from that source, with the source attached to the prompt and named in the caption; everyone else stays faceless. List and rule: docs/plans/likenesses.md. | 0; list drafted 2026-12-09 |
| 13 | **Hard chapters: a note, then the reader decides** | About 40 to 60 hand-picked chapters (Judges 19, 2 Samuel 13, Genesis 34, the 2 Kings sieges, Lamentations and others) carry a one-line note above the text in our voice, saying what happens and why the Bible tells it, with a link to a short page on why the Bible tells hard stories. No "trigger warning" label and no advice to skip. A Settings switch turns the notes off; on by default. When autoplay reaches a noted chapter, the narration pauses before it (music and scene sound keep playing) and a card shows the note with "I understand" and "Skip to the next chapter"; only while the notes are on (Rob, 2026-12-09). | 0 |
| 14 | **Where and why the Gospels differ** | A "Four Gospels, one life" section on the Jesus era front door, and a full page setting the four accounts side by side where they differ, with what scholars say about why, each view at its strongest. Linked from the "Did you know?" notes and the four Gospel book pages (Rob, 2026-12-10). | 0 |
| 15 | **Hard passages: key ideas and quizzes** | The hard-passages rule (name it once in plain words, no graphic detail) swept through the key-idea pages and the quizzes, as it was through the reader copy (Rob, 2026-12-10). | 0 |
| 16 | **Scholarly rigor pass** | Near the end of the MVP. An agent with no other context reads each glossary entry and one sheet using only the sources they cite, and fixes inaccuracies and overstatements. Where an entry is thin it adds sources, each one read and cited to the page or URL; scholarship first, old public-domain dictionaries (Easton, the Jewish Encyclopedia) only for background, and said to be old where their view is. Length follows what there is to say: major names (on a path, an era page, or named often; about 100 to 150) get a full one sheet of 500 to 800 words in the shared sheet layout, and the longer sheets already written are brought into it; everyone else gets 150 to 300 words, only as far as the sources go, never padded. Every entry has a tooltip summary of 25 words or fewer, at least one source besides Wikipedia, and at least one public-domain or CC picture from Commons, credited (old engravings, a photo of the place or an object), or is marked "no picture found" rather than given a weak match; the art rules hold (historical art may show God, generated art never; nudity tagged). A checked entry records the date in `checked`. Then the same pass over the era and book pages and everything in Beyond. Two agents at a time, no Fable, book by book (Rob, 2026-12-12). | 0 checked; 220 of 763 cite a source besides Wikipedia; 40 have a picture |
| 17 | **Elsewhere in the world** | Each era and book page has an "Elsewhere in the world" map: numbered dots on a small world map, the Bible's lands ringed, the events listed below by number, and dots that would overlap merged into one whose card lists them (mocked at /design/world). Up to four great powers of the time (the Maya, the Zhou, the Maurya) come before the events, each a glossary entry with a "Kingdom or empire" sheet, so the Atlas and the context pane can use it too. Nothing from the Bible's own lands, at most two events to a place; a book takes the years of the eras its stories are set in; no map for an era with no dates (Creation, Genesis). Every event or power shown gets its own one sheet in the sheet layout, sourced beyond Wikipedia, only as long as the sources go, marked draft and checked in the rigor pass, linked as "Read more" from its card and row. (Rob, 2026-12-12) | Map live on era and book pages; 0 of 221 sheets |
| 18 | **Guided reflections for every arc, book and path** | A set of 5 questions when the reader finishes each arc of a book (229 arcs) and in each path session (5 per path, Rob), and a set of 8 at the end of each book (66); none per chapter (Rob, 2026-12-13). No right answers and no scoring. Questions climb: Notice (what the verses say), Wonder (why they say it so), Weigh (what it means, where readers disagree, each side fairly), and every set ends with a personal spiritual question. Each arc's, book's and session's existing reflection prompt becomes its closing question, and all of it is optional: the Explorer stamp is every chapter read, and a reader who also answers any of the book's questions, guided or open, in 20 words or more, or 75 words across them, gets Explorer plus, a small solid diamond inside the open one (Rob, 2026-12-13). Answers save to the Journal (row 9). The card and the Journal view are built (2026-12-13, /design/reflections); Genesis and Ruth have sets, the other books keep their one question until theirs are written. The reader can answer again after a later read: the new answer is dated and kept beside the earlier ones, since a question can touch them differently each time. Written by Opus a book at a time in quiz order, marked draft; the hard-passages and debated-passages rules apply. | 0 |
| 19 | **Trim link prefetching** | Rob, 2026-12-13. On Dec 12 Vercel served about 81,000 requests for 291 counted page views, mostly links prefetching as they scroll into view on link-heavy pages, plus crawlers. At that rate Pro's 1M included requests cover about 70 monthly readers and the $20 credit about 170, and hosting reaches about $210 a month at 700 readers; trimmed, the limit moves to about 670 to 800 readers and hosting stays near $65 a month up to about 6,700. Links prefetch on hover, touch or focus instead of on sight; only the obvious next step (next chapter, next path session, the header nav) prefetches eagerly. robots.txt and edge caching checked for crawlers. Done when link-heavy pages no longer fire dozens of requests on scroll, next-chapter and nav taps still feel instant, and the before and after numbers (requests per page view on a local production build, Lighthouse mobile on the home page and a book page) are noted here. | Built 2026-12-13: links prefetch on hover, touch or focus (src/components/myrtle/link.tsx, every link in the app); eager only for the header nav, the home mark, next chapter, next idea, next path step and continue reading. Measured on a local production build, loading then scrolling to the bottom, 8 pages (/, /read, /read/genesis, /bible/gen/1, /eras/exodus, /glossary, /paths, /journey). Prefetch requests: 240 before, 79 after on desktop (235 to 76 on a phone); a page now makes about 10 (the nav's shells) however far it scrolls, where /journey made 47 and /read 39. All requests: 1,050 before, 850 after on desktop (967 to 761 on a phone), about a fifth fewer. Most of what is left is pictures, scripts and fonts, so the next cut in requests is pictures (/read/genesis loads about 4.8 MB). Lighthouse mobile, 3 runs each: home 76, 76, 76 before and 76, 76, 78 after (requests 76 to 69); /read/genesis 75, 75, 76 before and 75, 79, 76 after (100 to 91). Speed is held back by the largest picture (LCP about 6 s), not by prefetching. Crawlers: robots.txt keeps them out of /journey, /api, /design and /status; static pages are edge cache hits on myrtlebible.org. Draft |

Already built, and in the MVP as it stands:

- the Bible reader (BSB and KJV)
  - done 2026-12-10: the four chapters the LibriVox KJV reader skips (Exodus 22, 2 Chronicles 4 and 8, Job 14) get another public-domain LibriVox KJV reading, timed the same way, with a note on the chapter that a different reader reads it (Rob, 2026-12-10)
  - to do: listeners pick their narrator book by book, with a default per book (Rob, 2026-12-10). Rob sets defaults and offered voices on /narrators; each picked reading is then timed, and the player gets a reader choice.
- Then & Now
- the journey, cards and reviews
- reading settings
- progress kept in the browser
- feedback (/report)
- live at myrtlebible.org
- music under every chapter, with scene sound where a scene has one (all 1,189, draft until Rob hears them; 2026-12-11)
- a painted scene at the foot of every chapter (2026-12-11, draft)

My reading of item 3, open to change: a "path for" a person is a short path
of 5 to 8 stops through their story, such as Moses from the basket to Nebo.
For a place it is the place across time, for a concept a thread through the
Bible, and for an artifact the object's story, such as the ark.

Suggested picks:

- **People:** Abraham, Moses, David, Elijah, Ruth, Mary, Jesus, Peter, Paul,
  Joseph
- **Places:** Jerusalem, Egypt, Babylon, Bethlehem, the Jordan
- **Concepts:** covenant, kingdom of God, exile and return, sacrifice,
  justice and mercy
- **Artifacts:** the ark of the covenant, the tabernacle and temple, the
  Dead Sea Scrolls, the tablets of the law, the cross

Suggested story and topic paths:

1. The Whole Story
2. The Christmas Story
3. Jesus in the Old Testament
4. The Life of Jesus
5. Paul's Journeys
6. The Line of David (Rob, 2026-12-13: the 10th path, in the next release)
7. Easter Week
8. The Psalms for life
9. Prophets in a minute
10. Women of the Bible
11. The Parables of Jesus (Rob, 2026-12-07: "that would be a good path").
    About 12 stops, one parable each: the sower, wheat and weeds, the
    treasure and the pearl, the good Samaritan, the rich fool, the lost
    sheep and coin, the prodigal son, the unforgiving servant, the workers
    in the vineyard, the rich man and Lazarus, the Pharisee and the tax
    collector, the talents. Needs key ideas in Matthew and Luke (Mark 4's
    "Stories about God's kingdom" covers the sower).
12. The Exodus

Suggested Beyond paths (How We Got the Bible is already one):

- Second Temple Judaism
- The early church to 500
- The Bible in translation
- Archaeology and the Bible
- How Jews read the Bible
- The Bible in art
- Canons compared
- The other books: the Apocrypha, the Pseudepigrapha and the New Testament apocrypha, as history (Rob, 2026-12-09)

## Scale and method

The writing comes to about 700 key ideas, about 3,600 chapter questions, 40
or more paths and about 200 glossary entries. That takes weeks of steady
drafting. The method is the hydrate-book procedure
(docs/plans/hydrate-book.md), one book at a time, in story order, each a
commit:

1. Read the book's chapters from data/bible.
2. Write the book card with context and arcs.
3. Write the deck of ideas with verbatim quotes, and each idea's quiz.
4. Write the chapter quizzes.
5. Add the new people, places and objects to the glossary.
6. Add the book's sources, each one fetched and checked.

The validators must pass.

Paths, map places and Beyond paths come between books, as the books they
draw on land.

Research uses no more than 2 sub-agents at a time (Rob).

## Not in the MVP (after feedback)

- Accounts, sync and ratings (Supabase)
- Sponsors and Ko-fi
- The installable or mobile app
- Recorded audio
- New AI art (the art-needed log keeps growing)
- World history and church history beyond the Beyond paths (M5)
- Culture and music (M6)
- A history panel on My Journey: past reviews and quiz scores over time (Rob, 2026-12-08)

## Launch: its own name and domain, free, and a roadmap

Getting found and the launch itself: docs/plans/seo-and-launch.md.

Rob, 2026-12-10: Myrtle stands apart from Tiny Forest Labs, free, "i want
people to use it and get enjoyment or spiritual growth from it". His name
is a byline on How we built this, nothing more. Drafts ship marked draft,
with feedback asked for, since Rob can't review everything.

- **Domain.** Bought 2026-12-10 through Vercel: **myrtlebible.org** (the address)
  and myrtlebible.com (to point at it), auto-renewing, contact details
  hidden from public lookup. Options checked before buying: unregistered on 2026-12-10 (public RDAP lookup): myrtlebible.org
  (first choice), myrtlebible.com (to point at it), myrtlebible.app,
  readmyrtle.org, readmyrtle.com, readmyrtle.app, getmyrtle.org,
  getmyrtle.app, meetmyrtle.org, themyrtle.org, myrtlereader.com. Taken:
  myrtle.com, myrtle.org, myrtle.app, myrtleapp.com, myrtletree.org. Not
  confirmed either way (the lookup may not cover the ending): myrtle.bible
  (has its own registration rules), myrtle.faith, myrtle.study. Buying it is
  Rob's. Then: the site's links to myrtle.tinyforestlabs.com (book-art.ts,
  era-door.ts) and the feedback address (feedback.ts) move to it. Done: the
  links use myrtlebible.org, and the feedback address is
  support@myrtlebible.org, which Rob set up on 2026-12-11.
- **Fast pages.** Rob, 2026-12-10: "put optimization on the roadmap for mvp".
  Pages made quickly on the server and light for the reader, so the free
  plan's server time lasts and nobody waits: docs/plans/performance.md.
- **Roadmap page.** Built 2026-12-10 at /roadmap, marked draft: the first full
  release (target early 2027, the only date) and, after it, accounts and
  sync, home-screen install, iPhone and Android apps, ratings, accessibility
  and reading together, with no dates (Rob: "lets leave timing out of it
  other than MVP"). Keep its first list in step with this plan.
- **Keep Myrtle free page.** Donations (Ko-fi or GitHub Sponsors, one-time and
  monthly) that say plainly they pay for running Myrtle and building the
  roadmap, and nothing else: no promise to give a surplus away (Rob: "then we
  become a charity, im not sure i want that pressure"). What Myrtle costs
  each month beside what came in. Gifts to a person are not tax-deductible;
  the page says so. Rob hopes for about $50 a month: Vercel Pro and Supabase Pro. Hobby is
  "personal or non-commercial use" only (Vercel terms, section 4); checked
  2026-12-10, no Vercel page says whether a donation link counts, and a
  community question on exactly this (October 2026) has no staff answer. So:
  ask Vercel support in writing, or simply launch on Pro ($20 a month,
  includes $20 of usage, and image resizing comes back on). Done
  2026-12-10: Rob moved the team to Pro ($21.56 a month with tax), with a
  $40 spend alert that only notifies, and image resizing is back on.
  One gentle mention at a good moment, such as finishing a book; no banners.
  A "Want to sponsor Myrtle?" section (Rob, 2026-12-10): one sponsor at a
  time, chosen by Rob (for example a Bible society or a publisher). They get
  one plain credit line, such as "Narration this year supported by ...",
  with no tracking. Sponsors have no say over what Myrtle says. No ad
  network: ads would break the reading, bring tracking and a cookie banner,
  and put ads Myrtle can't choose next to Scripture.
  The account is Rob's to set up.
  Duet's brief (2026-12-14), merged here: route /support, titled "Keep Myrtle
  free", canonical and in the sitemap. A short note in Rob's voice (free, no
  ads, no paywall; tips pay for hosting and narration and buy time for new
  paths), one filled button "Leave a tip on Ko-fi" to ko-fi.com/myrtlebible
  in a new tab, a line that tips are optional and every feature stays free.
  Say "tip" or "support", not "donation". A footer link; no popups, banners
  or nags in the reader. Ko-fi clicks counted as one custom event, which the
  privacy page names along with Ko-fi. Kept from before, against the brief:
  the page still says plainly that tips go to a person, not a charity (so
  nobody takes them as tax-deductible), and the note says Myrtle is made
  with AI models, as How we built this does. Not taken: a branch and PR
  (Myrtle works on dev) and a settings-menu link (there is no about menu;
  the footer and How we built this carry it). Waiting on Rob: that the Ko-fi
  page exists at that address, whether the note is signed with his name
  (Myrtle's brand keeps it to a byline), and whether the one gentle mention
  after finishing a book stays. Built 2026-12-19: the monthly cost beside
  what came in (src/lib/support-ledger.ts, empty and hidden until Rob's first
  month's figures) and the sponsor section.

## Needs Rob

- Click the confirmation link the registry emails for the domains.
- Hear the music placed under each chapter on /design/sound-beds and mark
  what to keep.
- The donation account (Ko-fi or GitHub Sponsors).
- Optional: a separate "Myrtle" Vercel team, paid personally, to keep
  Myrtle apart from TFL (`vercel domains move`). Not needed for donations any
  more: the current team moved to Pro on 2026-12-10, and Pro allows them.
- Spend: art. (The quizzes were checked by hand on 2026-12-11, so the paid
  quiz checker isn't needed.)
- Whether item 3 means what I took it to mean.

Progress is tracked in the studio's status.yaml (the hub's Myrtle page).
