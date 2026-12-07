# Myrtle MVP: the first public version

Rob, 2026-12-06: "assume all content you are producing will be in the first
version... I will review but I won't review everything quickly... it will be
hopefully others' feedback as well that will help shape things once we have an
MVP."

## What the MVP is for

A public first version that someone new to the Bible can use from start to
finish, and that tells them how to give feedback. It ships with its drafts
showing (`SHOW_DRAFTS`), the footer note that it is drafted with AI and
sourced, and /report. Feedback from readers, and from Rob as he reads,
shapes what comes after. Nothing waits on a sign-off. Anything iffy gets
discussed and revised.

## In the MVP

1. **The Whole Story from start to end.** The main path walks the whole Bible
   in about 40 sessions, not only Genesis and Mark:
   - creation and the patriarchs
   - the Exodus and the law
   - the land: Joshua, Judges and Ruth
   - the kings: Samuel and David
   - the Psalms
   - the prophets and the exile: Isaiah, Jeremiah and Daniel
   - the return
   - Jesus, from the Gospels
   - the church, from Acts
   - the letters: Romans
   - the end: Revelation

   Each session has its key ideas, cards and a check, the same as today.
2. **The spine books, written in full.** These books get the Genesis
   standard: the opened book, 10 to 17 key ideas, quizzes, cards, and its
   people and places.
   - Genesis, Exodus, Joshua, Judges, Ruth, 1 and 2 Samuel, Psalms, Isaiah
     and Daniel
   - Matthew, Mark, Luke, John, Acts, Romans and Revelation

   This list follows the path. Jeremiah, Jonah and the rest keep what they
   have now.
3. **Every book opens.** All 66 spines on the shelf open to at least the
   About spread: author, setting, date, the short version and its parts. A
   book Myrtle hasn't written in full says so, and links to its Bible text.
4. **The shorter paths, complete:**
   - The Christmas Story (done)
   - Jesus in the Old Testament (done)
   - How We Got the Bible, eras I to VI
5. **What's already built:** the Bible reader with BSB and KJV, the glossary,
   Then & Now, the journey, cards and reviews, reading settings, and
   progress kept in the browser.
6. **Pictures:** public-domain art from Commons wherever it fits, credited,
   with neutral placeholders elsewhere. No new AI art without Rob's go-ahead.
7. **Feedback:**
   - /report, with GitHub issue forms and email
   - the AI note on every page
   - a short "this is a first version" welcome
8. **Quality bar:**
   - `npm run check` passes.
   - The pages pass an axe accessibility scan, and a keyboard pass is done.
   - Reading pages score Lighthouse 95 or more.
   - Every page works on a phone at 390px.
   - Credits and licences are complete.
9. **Live** at myrtle.tinyforestlabs.com on its own Vercel project.

## Not in the MVP (after feedback)

- Accounts, sync and ratings (Supabase)
- Sponsors and Ko-fi
- The installable or mobile app
- Recorded audio
- New AI art
- World history and church history (M5)
- Culture and music (M6)
- More Atlas layers
- Writing the remaining books in full: they open, but only to About

## Needs Rob

- The Vercel project and the DNS record for myrtle.tinyforestlabs.com.
- Check that the mailbox myrtle-feedback@tinyforestlabs.com exists.
- Any spend: the quiz checker (about $8.50), and art.

## Order of work

1. Exodus, then Whole Story sessions for the Exodus and the law.
2. Joshua, Judges, then 1 and 2 Samuel, with their sessions. Ruth joins the
   path here.
3. Psalms, Isaiah and Daniel, then the exile and return sessions.
4. Matthew, Luke and John, filled out, with the Gospel sessions.
5. Acts, Romans and Revelation, with the closing sessions. Romans joins the
   path.
6. How We Got the Bible, eras III to VI.
7. Every book opens: About spreads for the other 49 books.
8. The quality pass: axe, Lighthouse, phone, credits.
9. Small UX items as they come up. The Bible side panel in quizzes is the
   first.

Progress is tracked at the top of docs/PROGRESS.md.
