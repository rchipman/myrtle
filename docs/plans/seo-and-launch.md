# Search and launch plan

Rob, 2026-12-10: "build a SEO improvement an marketing plan for the site that
we can chip away at before launch". The target for the first full release is
early 2027. Myrtle is free, has no ads and needs no account
(docs/plans/mvp.md, "Launch"). Tick items off here as they ship.

## Where we stand (2026-12-10)

- Search engines can barely see Myrtle. There is no sitemap, no robots file,
  no `metadataBase` and no share cards (Open Graph or Twitter images).
- 38 of 42 pages set a title and description, and the root layout has a good
  default description. The dynamic pages (glossary entries, books, key ideas,
  chapters, eras, deep dives) build their own metadata.
- There is a lot to index:
  - 1,189 chapters;
  - 66 book pages and their key-idea pages;
  - about 550 people and places, and 207 reference entries;
  - 11 era front doors;
  - the deep dives, the Atlas and the glossary.
- The domain isn't chosen yet (first choice myrtlebible.org). Nothing gets
  submitted to search engines until it is, because moving domains afterwards
  costs the ranking we earned.

## How people find Bible sites

1. **Search.** By far the biggest door. People type questions: "who was
   Melchizedek", "map of Paul's journeys", "summary of Judges", "what does
   Ecclesiastes mean". Bible Gateway, Bible Hub and GotQuestions own verse
   text, and we don't try to beat them there. We go after people, places,
   book summaries, maps, timelines and "why" questions, where our pages are
   richer than theirs.
2. **The calendar.** Bible reading jumps around January 1, at Lent (Ash
   Wednesday is February 10, 2027) and at Easter (March 28, 2027).
3. **Leaders who bring a group.** A pastor, youth leader, small-group host
   or homeschool parent shares one link and 10 to 30 people follow.
   Homeschool families may be the best fit: quizzes, awards, maps,
   narration, no account.
4. **The story of how it was made.** Free, no ads, built by one person with
   AI. It suits Hacker News and Product Hunt, but expect scrutiny. Lead with
   what people can try, and point to How we built this for the AI.

## Before launch: the foundations (do now, cheap)

- [x] `src/app/sitemap.ts`: every public page. Leave out /status, /narrators,
      /journey/\* and anything else marked `robots: { index: false }`.
- [x] `src/app/robots.ts`: allow everything, point at the sitemap, disallow
      /status and /journey.
- [x] `metadataBase` in the root layout, read from one constant for the site
      URL, so the domain move is a one-line change. The same constant
      replaces the myrtle.tinyforestlabs.com links in book-art.ts and
      era-door.ts.
- [x] Share cards (2026-12-10). The default card is the M and the name beside
      Thomas Cole's Garden of Eden (src/app/opengraph-image.jpg); books,
      chapters and eras show their own picture (src/lib/share.ts). People and
      places wait for bigger portraits. The plan was:
  - books and chapters use the book's painting;
  - people and places use their medallion or picture;
  - eras use the era sketch.
- [x] Canonical URLs (2026-12-14): every indexable page names its own
      address through src/lib/seo.ts; the open-book test points at its idea
      page. npm run check:pages checks it on every page kind.
- [ ] Check every page type for a unique, specific title and a description
      under 160 characters that answers the searcher's question. For
      example, a person's description says who they were in one line, not
      "Glossary entry".
- [ ] Structured data, only where it is honest and simple:
  - `BreadcrumbList` on books, chapters and entries;
  - `Article` on deep dives and era front doors;
  - `Place` with coordinates on Atlas places.
  - No FAQ markup unless a page really is questions and answers.
- [x] A crawl check: every sitemap URL returns 200, has one h1 and has no
      broken internal links, and logs no console or page error
      (`npm run check:crawl` on a `next start`; 2026-12-16: 3,031 pages and
      8,146 more links, no problems, 40 minutes).
- [ ] Speed on phones: once on Pro, turn image resizing back on
      (memory: image-resizing-off). The 24 MB of book paintings is the
      biggest win.

## Before launch: pages that answer searches

These are pages we mostly have already. Make sure each one answers its
question in its first two sentences, plainly.

- [ ] **Book pages**, aimed at "summary of {book}", "who wrote {book}" and
      "when was {book} written". The opening paragraph says what the book is,
      when and by whom (with the debate in a plain clause, per
      debated-passages), and its big ideas.
- [ ] **People and places**, aimed at "who was {name}" and "where is
      {place}". Glossary entries open with one plain line, then the story,
      the map and the passages.
- [ ] **Maps**: "map of Paul's journeys", "map of the Exodus", "map of
      Israel in Jesus' time". Each journey and era map needs its own
      linkable page or anchor with a real title. Today it is mostly one
      Atlas view.
- [ ] **Timelines**: "Bible timeline", "when did {event} happen". The era
      front doors and the date cards can carry this.
- [ ] **"Why" pages**: where and why the Gospels differ (MVP goal), why
      the Bible tells hard stories (the hard-chapters page), and the
      Beyond pages on where scholars disagree.
- [ ] **Read and listen**: "listen to the Bible free", "audio Bible with
      text", "KJV audio read along". The /bible landing page should say
      plainly that every chapter is read aloud, word by word, in BSB and
      KJV, free.

## Before launch: places to be

- [x] **Google Search Console.** Domain verified 2026-12-10 by a DNS
      CNAME on Vercel. Submit the sitemap once the site is live. It's free,
      and it shows what people searched to find us.
- [ ] **Bing Webmaster Tools.** Can import the site from Search Console.
- [x] **Analytics.** Vercel Web Analytics on the free tier, on since
      2026-12-10: no cookies, no consent banner, page views and where
      visitors came from. The free tier caps monthly events and keeps a
      short history; Pro raises both. Plausible (about $9 a month) is the
      fallback.
- [ ] **Say so on How we built this.** One line: we count page visits
      without cookies, and reading progress stays in your browser.
- [ ] **A "Using Myrtle with a group" page.** One page a leader can
      forward: a suggested path for 6 to 8 weeks, how the quizzes and
      awards work, and no accounts needed. Doubles as a homeschool page.
- [ ] **A short launch video or GIF** (30 to 45 seconds): a chapter read
      aloud with the words lighting up, the Atlas, an award. Used
      everywhere below.
- [ ] **A press and creator kit**: a one-paragraph description,
      screenshots, the video, and the How we built this link.

## Launch: when and where

- **When.** Aim to be public before Ash Wednesday, February 10, 2027, with
  the Whole Story path ready as the "read through Lent and Easter" offer.
  If the MVP slips, the next good moment is the new school year
  (August 2027) for homeschool families.
- **Soft launch first** (2 to 4 weeks before):
  - friends, family and any church or group Rob is part of;
  - a small homeschool co-op or two;
  - feedback through /report.
  Fix what they find.
- **Then, one at a time, so we can answer every comment:**
  - [ ] Reddit: r/Bible, r/homeschool, r/OpenChristian, r/Christianity.
        Read each subreddit's self-promotion rules first. Post as Rob, a
        person who made a thing, never as an ad. r/AcademicBiblical only
        once the drafts are checked; it will test our scholarship hard.
  - [ ] Hacker News (Show HN) and Product Hunt: the free, no-ads,
        built-with-AI story, and How we built this.
  - [ ] Homeschool curriculum review blogs and Facebook groups.
  - [ ] Christian tech and education newsletters and podcasts. Write
        personally and briefly, with the kit.
  - [ ] Any church or seminary contacts Rob has.

## After launch: what keeps people coming back and telling others

- Share an award ("I finished Genesis in Myrtle") as a card with the book
  scene. Each share is an invitation.
- Share a chapter or a map at the exact spot, with a good share card.
- Reading plans tied to the calendar: Advent, Lent, a year through the
  Whole Story.
- The installable web app, then the iPhone and Android apps (roadmap).
- A monthly note on the roadmap page on what's new. No mailing list until
  accounts exist.

## Watch out for

- **AI in religious spaces.** Some people will dismiss Myrtle on sight.
  Answer with openness: How we built this, the draft labels, the sources on
  every claim, and an easy way to report problems. Never argue.
- **Theology fights.** Myrtle shows where scholars and traditions differ and
  lets the reader decide. Say that once, kindly, and don't get pulled in.
- **Thin pages.** Don't make pages just for search. Every page we submit
  must be one we'd be glad to have a reader land on.
- **The domain.** Don't submit anything to search engines or post anywhere
  until the domain is chosen and the site lives on it.
