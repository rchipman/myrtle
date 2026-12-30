# Speed plan: fast pages, a light server

Rob, 2026-12-10: "put optimization on the roadmap for mvp and build a plan for
it". Part of the first full release (docs/plans/mvp.md, "Launch"). Tick items
off here as they ship.

## Why now

- Myrtle went online on 2026-12-10 on Vercel's free plan (Hobby). The free
  plan includes 4 hours of server time (Active CPU) a month for everything on
  the account. If a limit is reached, our understanding is that Vercel pauses
  the sites until the 30-day window resets rather than charging (to confirm).
  The same day Rob moved the team to Pro: limits are now paid for from a $20
  monthly credit, with a $40 spend alert, so slowness costs money instead.
- To make the build fit, only one page of each kind is made ahead of time
  (src/lib/prerender.ts, PRERENDER_EACH = 1) and each page may take up to 10
  minutes (next.config.ts, staticPageGenerationTimeout). Every other page is
  made on its first visit, then cached.
- Pages are slow to make. In a local build with 9 workers (2026-12-10), the
  era front doors (/eras/exile, /return, /jesus, /early-church,
  /after-the-bible), /generated-art and a glossary person page
  (/glossary/person-aaron) each took over 60 seconds. On Vercel's one worker
  the chapter pages timed out too.
- So the first crawl by Google (about 2,800 pages in the sitemap) could use a
  real share of the 4 hours, and a first-time reader may wait seconds for a
  page nobody has opened yet.

## Targets

- Any page made from scratch in under 2 seconds of server time, most under 1.
- A page already made opens from the cache (CDN) in under half a second.
- The Vercel build finishes in under 10 minutes, with the 60-second default
  timeout back in place.
- Normal traffic uses under half of the free plan's monthly server time.
- On a mid-range phone, the home page, a chapter and a book page score 90 or
  more for performance in Lighthouse, and the reader can start reading within
  2.5 seconds (Largest Contentful Paint).

## Steps

- [x] **1. Measure.** Time a first visit and a repeat visit for one page of
      each kind on myrtlebible.org, and note the slowest. Check Vercel usage
      (`vercel billing usage`) every few days while Google crawls. Record the
      numbers here so later steps show their gain.
      - 2026-12-11, local production build of dev (`next build`, 9 workers,
        then `next start`, one request at a time): the build took 3 min 25 s.
        First visit to a page not made ahead of time: book page 2.9 s, scene
        2.9 to 3.1 s, chapter 3.2 to 3.3 s, glossary person 2.4 s, reference
        2.3 s. Pages made ahead of time (home, Atlas, era front doors, paths,
        My Journey, /generated-art): 2 to 30 ms. After the first visit every
        page came from the cache in 2 to 7 ms (x-nextjs-cache HIT). So the
        pages made on demand are just over the 2-second target. A chapter
        page is 890 KB to 1.5 MB of HTML, about 110 KB compressed; two
        thirds of it is the page's data repeated for the browser.
      - 2026-12-13: Speed Insights is on (free tier). Its numbers show in
        the Vercel dashboard only: reading them with `vercel metrics` needs
        Speed Insights Plus ($10 a month for the project plus $0.65 per
        10,000 data points on Pro). Rob and Claude agreed to stay free until
        launch and measure with Lighthouse and timed visits; reconsider Plus
        for launch month.
      - 2026-12-29: staying free for launch, with one page load in 20 reporting
        (`sampleRate` 0.05 in `src/app/layout.tsx`). Room for about 40,000
        page views a month; if Web Analytics shows more, lower it.
      - 2026-12-13, myrtlebible.org at a32ad038 (curl, one request at a
        time, pages nobody had opened since the release; raw numbers in the
        session notes). First visit, time to first byte: chapter 6.7 to 7.5 s
        (Romans 8, John 12, 1 Thessalonians 5); book page 3.7 to 10.2 s
        (Colossians, John, Proverbs); key idea 3.6 to 3.8 s; glossary 3.1 to
        4.3 s; reference 3.1 to 6.6 s. Second visit: 0.1 to 0.3 s from the
        CDN (HIT). Era front doors, paths, home, the Atlas, the glossary
        index, /read, /scenes and Genesis 1 are made ahead of time: 0.1 to
        0.3 s on a first visit too. So on Vercel a page made on demand takes
        2 to 3 times as long as on Rob's machine.
- [x] **2. Find where the time goes.** Profile the slowest pages locally (a
      production build with `next start` and Node's profiler). Likely causes:
      - parsing the big content and data files on every page instead of once;
      - scanning every chapter or every name to build one page's lists
        (people in an era, verses for a person, art for a page);
      - pages that do work for sections the reader may never open.
      - 2026-12-13, found and fixed (local production build, Node's CPU
        profiler over 8 pages nobody had opened):
        - About half of all server time went to the scripture reference
          parser: the same references ("Ruth 1:16–17") were parsed again on
          every page and in every list. parseRef now keeps each result
          (src/lib/bible/reference.ts).
        - A chapter page rebuilt the book list, the journey catalog and the
          awards over and over (visibleBooks alone hundreds of times), about
          0.7 s a page. They are now worked out once per content load and
          shared, frozen (`once` and `frozen` in site-content.ts); also each
          book's ideas and quizzes, the visible deep dives and reference
          entries, each reference's chapter span and each Then & Now search
          pattern.
        - Result, first visit to a page nobody had opened (time to the last
          byte, one request at a time): chapter 0.46 to 1.0 s (was 1.75 to
          3.2), book 0.36 to 0.53 (was 1.6 to 2.9), key idea 0.24 to 0.37
          (was 1.5 to 1.7), glossary 0.28 (was 1.5 to 2.0), reference 0.27
          (was 1.5 to 1.9). The first page after the server starts is
          still 0.8 to 2 s: that is loading the content (step 3). The build
          went from 3 min 25 s (2026-12-11) to 2 min 27 s.
        - Found for step 6: `verseHref` in src/lib/bible/bible-href.ts is the
          only reason the reference parser (about 290 KB before compression)
          ships to the browser, in at least 10 client components.
- [x] **3. Do the heavy work once, at build time.** Where a page scans
      everything, have a script write a small index file instead (for example
      era to people, person to verses), checked by `npm run validate`, so a
      page reads only what it shows.
      - 2026-12-14, first half (local production build, Node's CPU
        profiler on a fresh server): before, the first chapter page after
        a server start took 2.6 s. Loading the content was only about
        0.6 s of it. The rest:
        - The site layout built every collectible card face (art, verse
          text, speech colours) on every request, only to read the quiz
          ids for the Path's progress, about 1 s. `pathIndex` now reads a
          light `cardQuizzes()` map, and the card faces, the path index
          and each visible path are built once per content load.
          Checked: the output of every path index and all card faces is
          byte-identical to before.
        - Each visible path rebuilt the map of every idea, and pages ask
          for all of them; now built once.
        - The chapter's Then & Now words ran 580 search patterns against
          every verse, and `chapterLinks` ran three times per chapter page.
          A plain text check now skips the patterns a verse can't match,
          and `chapterLinks` is built once per request. Checked: the same
          7,451 matches over all 31,086 BSB verses.
        - Result, local, one request at a time: the first chapter after a
          start went from 2.6 to 0.9 s, the next ones from 1.0 to 0.3 s.
          The first glossary page went from 1.0 to 0.46 s, the next from
          0.30 to 0.05 s. A path step or My Journey right after a start
          takes 0.46 s. Making the static pages at build went from 62 to
          28 s.
        - Left for the second half: most of the 0.9 s is now reading and
          checking all the content (about 0.25 to 0.6 s) and loading the
          server code. A combined, already-checked content file written
          at build would cut the first part. `npm run validate` already
          checks every file before a commit.
      - 2026-12-14, second half: the content is now read and checked once,
        before the build (`npm run content:snapshot`, the prebuild step,
        which stops the build on any content error), and written to
        .snapshot/content.json (10.9 MB, ignored by git, shipped with every
        server function). A production server reads that one file, about 25
        ms, instead of every file in content/ with its checks, about 0.3 s;
        dev and tests still load live, and a server without the file falls
        back to loading live. Checked: the content comes back from the file
        deep-equal to a live load. Result, first chapter after a server
        start, chapters nobody had opened, five each: 0.57 to 0.73 s (was
        0.82 to 0.91). To check on Vercel: the build log should show
        "content snapshot" before the Next build.
- [ ] **4. Cache what doesn't change.** Content changes only when we deploy,
      so mark the content loaders with `"use cache"` and a long cache life
      (Next's Cache Components), and keep each page's static shell as large
      as possible.
      - 2026-12-15, set aside: not needed now. With the content snapshot
        (step 3), every page kind check:speed times is made in under 1 s
        (first chapter after a start 768 ms, next chapters 312 ms, a key
        idea 124 ms, the glossary 569 ms, a reference page 412 ms), well
        inside the 2 s target. Caching the loaders would copy the 10.9 MB
        content into the cache to save about 25 ms. Pick it up only if
        check:speed starts failing.
- [x] **5. Stop tracing the whole project.** Four file reads built from
      `process.cwd()` (status-index.ts, mvp-status.ts, text-core.ts,
      load.ts) make Vercel copy the whole project into every server
      function; next.config.ts works around it with
      outputFileTracingExcludes. Point those reads at fixed folders so
      functions are small and start fast, then drop the workaround.
      - 2026-12-14: the build named three reads that traced the whole
        project (the speech files in text-core.ts, joined after an `&&`,
        and the entity folders in load.ts, joined from a variable). With
        their folders written out, the build gives no such warning, and the
        server code of a function on Vercel (files in git) fell from about
        98 MB to 48 MB for a glossary or book index page; a chapter page is
        87 MB, 38 MB of it the narration timings it reads. The exclude list
        in next.config.ts stays: without it the build still copies docs/art
        and public/art (about 490 MB) into every function. Left: the map
        stills' existence checks copy public/maps/books (5 MB).
- [x] **6. Lighten what the reader downloads.** Check the JavaScript sent with
      the chapter reader and the home page, load the Atlas map, audio and
      quizzes only when opened, and check image sizes (image resizing is
      back on since the move to Pro, and billed per 1,000 resizes).
      - 2026-12-11, measured on myrtlebible.org (cached pages, HTML as
        sent): /atlas 1,096 KB, of which 734 KB was the map's data in the
        page (342 world events 422 KB, 236 places 286 KB); home 548 KB,
        with 188 KB of it every "Did you know" fact for the carousel;
        /bible/gen/1 309 KB. Every page preloads 7 font files. Lighthouse
        on mobile gave /atlas 36 (Rob's note).
      - Done (branch perf/atlas-light-payload): the Atlas page sends only
        what the map draws; each place's ideas, its say-it and original
        names, and each event's picture, detail and sources come from
        /atlas/details (built with the site) when the browser is idle or a
        card opens. Geist Mono is no longer preloaded (only /design uses
        it).
      - 2026-12-13, pictures and maps (local production build, Lighthouse
        mobile, 3 runs): the maps on book pages, era front doors and place
        sheets now load only when the reader scrolls near them
        (src/lib/use-near-view.ts), so Genesis sends 1,393 KB on load
        instead of 3,446 KB (map tiles 1.8 MB, scripts 724 KB to 455 KB),
        and its unused JavaScript fell from 246 KB to 98 KB. Each page's
        first big picture (the home hero, a book's cover sketch, the era
        and idea paintings) is now fetched first (fetchPriority high, not
        lazy); Lighthouse found the book sketch lazy-loaded before. The drop
        cap font is no longer preloaded. Scores: home 76, 76, 75 (same),
        Genesis 77, 77, 79 (was 75, 79, 76). Lighthouse's simulated phone
        still puts the largest picture at about 6 s, because it counts
        every byte fetched before it on a slow line: 272 KB of fonts and
        about 450 KB of scripts come first. Measured in the browser, the
        picture paints at about 0.1 s on this machine.
      - Still to do: the chapter page's hidden second translation, which
        waits for Rob. Every chapter's HTML carries the KJV as well as the
        BSB, hidden, so the switch is instant: about 11 KB of 67 KB
        compressed on Genesis 1 and 32 KB of 130 KB on Psalm 119. Fetching
        the KJV only when a reader picks it would save that on every
        chapter, but a KJV reader would wait a moment on each new chapter
        (or the choice could be remembered so their pages come with the KJV
        instead). A visible change, so it is Rob's call.
      - 2026-12-14: the scripture reference parser (about 150 KB of
        JavaScript) no longer goes to the browser. It went to every page
        only because the "Go to Genesis" verse link used it; that link now
        looks the book up by name (lib/bible/verse-link.ts), and a test
        holds it to the parser over all 8,102 quote references in content/.
        Pages still load about 1.3 MB of JavaScript before compression
        (home 1,266 KB, a chapter 1,385 KB), so the rest of this step stays.
      - 2026-12-14: the home page's "Did you know" facts and verses (186 KB)
        moved out of its HTML into /api/home-cards, prerendered and fetched
        once the card loads (it already waited, invisible, for the reader's
        progress). The home page's HTML went from 568 KB to 363 KB.
      - 2026-12-14, fonts: every page preloaded five files (239 KB). In the
        first screen of the home page, a chapter, a book, a key idea and the
        glossary, IM Fell English italic was never used, so it is its own
        face now, not preloaded (58 KB less before the first picture); it
        shares the family name, so italic Fell text still gets it. The
        other four are used in first screens (Garamond italic on chapters
        and book pages), so they stay. Left in this step: the hidden second
        translation and the JavaScript sizes.
      - 2026-12-14, JavaScript: the content schema (every zod schema for
        content/) went to every page, because three picture modules
        (art.ts, scenes.ts, book-art.ts) checked their manifests with it in
        the browser, and two lists (GENRES, PLACEHOLDER_KINDS) were imported
        from it. The content loader already checks those manifests for
        validate and the server, so the browser now reads them as they are,
        and the lists live in src/lib/content/enums.ts. About 25 KB less on
        every page (home 1,241 KB, a chapter 1,359 KB before compression).
        Then the progress model (src/lib/progress/model.ts), the only
        browser code using zod, moved to zod/mini: the same checks on the
        reader's saved progress in a smaller build (old and new schemas
        compared on over a thousand good and broken records, same results).
        Another 51 KB off every page: home 1,190 KB (345 KB compressed), a
        chapter 1,308 KB (383 KB). Then the big celebrations (a book's stamp or
        seal, a full deck, a walked path's passport) began loading only when
        one is due: the check for one moved to progress/lifts.ts and
        celebration.tsx loads AwardLift with next/dynamic. The glossary and
        the Atlas each drop 106 KB, a book page 32 KB, home and a chapter
        about 18 KB (home 1,171 KB, a chapter 1,290 KB, the glossary 1,066
        KB). Still sent: the portraits manifest (168 KB raw, 18 KB
        compressed; notes and sources are 78 KB of it, but trimming them
        needs a generated slim copy, so it waits) and the passport code on
        home and chapter pages, through journey-row and chapter-finish.
      - 2026-12-14, the passport code: chapter and book pages carried it
        (a 73 KB chunk) only because the deck card and the book numbers
        took two small marks from journey-row, which draws the passport
        covers, and the guided reflection imported the card's celebration.
        The marks (CardMark, BookEmblem) now live in progress/marks.tsx and
        the card's celebration loads when one is due. A chapter page sends
        1,251 KB of JavaScript (was 1,322 KB); book pages no longer load the
        chunk either. Home keeps it: its path card draws the passport, and a
        path step keeps it for the passport button.
      - 2026-12-15, the last of this step: the stamp drawings (21 KB)
        went to every page only because the path arcs took the stamp inks
        from stamp.tsx; the inks live in passport/ink.ts now. And the
        browser reads content/art/portraits.browser.json, the portrait
        manifest without its notes and sources (168 KB to 84 KB, 18 KB to
        7 KB compressed), made by `npm run art:slim`; the pre-commit hook
        fails when it is out of date and the build remakes it. Every page
        kind drops 85 to 105 KB before compression, 11 to 17 KB after: a
        chapter 1,006 KB (375 KB compressed), home 1,007 KB, a key idea
        893 KB, the glossary 965 KB. What is left is mostly Next and React
        (464 KB), zod/mini for the saved progress (56 KB, kept on
        purpose) and icons. The KJV stays in the chapter's HTML: Rob kept
        the instant switch (kjv-on-demand, 2026-12-15). Step done.
- [ ] **7. Make the popular pages ahead of time again.** Once pages are fast,
      raise PRERENDER_EACH (or list the pages people open most: the book
      pages, first chapters, era front doors) and remove the 10-minute
      timeout.
      - 2026-12-14: every book page and every book's first chapter (132
        pages) are now built ahead of time (prerenderPopular in
        src/lib/prerender.ts), and the 10-minute page timeout is gone. A
        local production build makes 372 pages in 60 s with 9 workers (80 s
        in all). Era front doors and paths were already built ahead. Check
        the Vercel build time on the next deploy before adding more kinds.
- [ ] **8. Keep it fast.** Note the build time and the slowest page in each
      deploy, and add a check that fails if a page kind gets much slower.

## Not in this plan

- Moving to Vercel Pro. Done 2026-12-10, with a $40 spend alert. It raises
  the limits but doesn't make pages faster, and on Pro slow pages and long
  builds cost money instead of hitting a wall, so this plan still matters.

## Step 8 done, 2026-12-14: keep it fast

`npm run check:speed` (scripts/tfl-kit/check-speed.mjs, from the TFL kit) starts the production server
after a build and opens one page nobody has opened for each kind: the first
chapter after a start, a chapter, a key idea, a glossary entry, a reference
entry (pages in scripts/check/speed.json). It fails when a kind takes more
than half again its baseline (and at least 250 ms more), or over 2 s, and
refuses a run where a page came from the cache, since that says nothing.
Every good run, with the build time, goes into docs/plans/speed-log.jsonl.
`build:main` runs it after the release build. First baseline on this
machine: first chapter after start 768 ms, chapter 312, key idea 124,
glossary 569, reference 412. Accept a change on purpose with
`npm run check:speed -- --update`. Plain Node with no project imports, so
the TFL kit can carry it (status tfl-kit-speed).

## First paint on a phone, 2026-12-19 (lcp-pictures)

Lighthouse 12, mobile, a local production build of dev. "Throttled" is devtools
throttling (the page really loads on slow 4G and a 4x slower CPU); "simulated" is
Lighthouse's default estimate, which charges every byte fetched before the paint.

| Page | Throttled LCP before | after | Simulated LCP before | after | Score before | after |
| --- | --- | --- | --- | --- | --- | --- |
| Home | 2.76 s | 1.96–2.02 s | 5.45 s | 5.49 s | 88 | 95 |
| John 3 | 2.66 s | 1.97–2.04 s | 5.80 s | 5.34 s | 92 | 97 |
| Ruth (book) | 3.02 s | 2.33–2.40 s | 5.87 s | 5.36 s | 89 | 94–95 |

Live before, throttled: 2.76 / 2.97 / 3.55 s. No page shifts its layout (CLS 0).

What held first paint: four preloaded font files (181 KB) went at high priority
beside the render-blocking stylesheet, which then finished at about 2.5 s. Only
EB Garamond's upright stays preloaded: with it off too, John 3's text reflowed
when it arrived (CLS 0.48). Geist, IM Fell and Garamond's italic now load on use.
The book page's background sketch, its phone LCP, is asked for at 32rem below
64rem wide (`sizes`), so a 3x phone fetches 1920 wide, not 3840.

The simulated figure stays above 2.5 s: it counts the page's scripts and HTML
(the seo-html-weight item) and is not a measure of what a reader waits for.
