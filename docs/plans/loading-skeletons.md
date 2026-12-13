# Loading skeletons, per page type

Draft plan, 2026-12-13. All five steps built. Measured on the production build
(a32ad038, phone viewport): CLS 0.007 on /journey, 0.007 on the Ruth test,
0.054 on /atlas, 0.001 on Genesis 1. All are under 0.1; the audit had measured
0.77 on /journey.

- **Step 2, client waits:** journey tabs, book test, path test and review
  (273dcb40); look it up's journal (SkRow) and chapter (SkVerses), the mini
  reader's chapter text (SkVerses) and saved marks' verse text (SkLine). The
  four maps already hold their shape with the land colour box (aspect or fixed
  height), so they keep it. Small progress-gated bits (reading ticks, the
  reflection box) stay `null`: they land in one frame, below the fold.
- **Step 3, route files:** 36 `loading.tsx`, one per route folder, each a
  one-line organism (IndexSkeleton grid or list, ArticleSkeleton,
  JourneySkeleton per tab, FlowSkeleton, ChapterSkeleton, MapSkeleton over the
  land colour on /atlas). Home has none: its hero is static.
- **Step 5:** the consolidation page's Loading row now points here.

## Where Myrtle actually waits

Every content page is built ahead of time (generateStaticParams, Cache
Components on). There is no `loading.tsx` and no `<Suspense>` anywhere yet.
That gives two kinds of wait:

1. **Waits readers see today.** The page arrives, then something in the browser
   loads:
   - **Journey tabs:** progress is read from the device, then
     `/api/journey/review` and `/api/journey/faces` are fetched.
   - **Book test, path test, review, path session:** each waits on progress.
   - **Maps:** atlas-map, era-atlas, sheet-atlas and chapter-map fetch their data.
   - **Reading extras:** mini-reader, read-along voices, look it up (verses),
     deck-card and all-marks.

   Today these show a "Loading…" line, `null`, or an empty `min-h` box.
2. **Navigation waits.** A link is clicked before its page is prefetched, on a
   slow connection or a link far down the page. A `loading.tsx` in the route
   folder is prefetched itself and shows at once. These waits are short and
   rarer, but free to cover once the organisms exist.

Order of work follows that: client waits first, route files second.

## Design rules

- **Same shape as the real thing.** A skeleton takes the same boxes, heights
  and gaps as what replaces it, so nothing jumps. The test: CLS stays under
  0.05 on /journey, a book test and /atlas. The audit measured 0.77 on /journey.
- **Quiet.** Blocks in `ink/5` on parchment (`on-ink/10` on ink), the
  ordinary radii. A slow breathing pulse (about 1.6s), not a sweeping shimmer.
  No motion under `prefers-reduced-motion`.
- **No flash on fast loads.** Show nothing for the first 150ms. Once a skeleton
  shows, keep it at least 300ms. Progress from the device usually lands in one
  frame, and a flickering skeleton is worse than none.
- **Accessible.** The wrapper is `role="status" aria-busy="true"`, and the
  blocks are `aria-hidden`. A visually hidden line keeps today's words
  ("Loading your journey…"), so the `Loading` component lives on inside it.
- **Text stays text when it's known.** If the page already knows the title
  (book name, chapter number), render the real heading and draw blocks only
  for what is missing.

## Atoms (`src/components/myrtle/skeleton.tsx`)

| Atom | What it stands for | Props |
|---|---|---|
| `SkLine` | one line of text | `w` (full, 3/4, 1/2, 1/3), `size` (body, ui, headline) sets height to the line-height |
| `SkBlock` | picture, scene, card face, map | `aspect` or `h`, `rounded` |
| `SkCircle` | medallion, seal, stamp, avatar | `size` |
| `SkPill` | button or chip | `w`, matches Button heights (sm, md) |
| `Skeleton` | the wrapper: delay, minimum time, role/aria, hidden label | `label`, `children` |

All of them share one recipe constant (`SK`: `bg-ink/5 animate-[sk-breathe] motion-reduce:animate-none`).

## Molecules (small groups the organisms reuse)

- `SkHeading`: a kicker line plus a headline line.
- `SkParagraph`: n lines, the last one short.
- `SkCard`: SkBlock plus two lines (book card, path card, deep-dive card).
- `SkRow`: SkCircle plus two lines (glossary, people, marks, sources).
- `SkVerses`: verse-number dots plus reading-size lines.
- `SkChoices`: three or four SkPill-tall answer rows.

## Organisms, one per page type

| Organism | Page type | Routes |
|---|---|---|
| `ArticleSkeleton` | article with hero | /read/[book], /read/[book]/[idea], /eras/[era], /deep-dives/[id], /glossary/[key], /reference/[id], about pages |
| `IndexSkeleton` (grid or list variant) | index of cards or rows | /read, /bible, /paths, /deep-dives, /glossary, /scenes, /sounds, /narrators, /sources, /credits, /generated-art |
| `ChapterSkeleton` | Bible chapter | /bible/[book]/[chapter] (route); mini-reader and look it up use `SkVerses` |
| `JourneySkeleton` (variants: road, shelf, deck, marks, due, awards, settings) | journey tabs | /journey/* |
| `FlowSkeleton` | one-card-at-a-time flows | book test, path test, review, path session, open book |
| `MapSkeleton` | maps | /atlas, era atlas, sheet atlas, chapter map |
| `HomeSkeleton` | home | / (route file only; the hero is static, so this is mostly insurance) |

The journey variants keep the levels header real, because it is drawn from
the device, and draw only the tab body.

## Steps

1. **Atoms, molecules and a /design section.** A "Loading skeletons" section
   with the standard state switcher (Loading / Loaded), showing each organism
   beside the real component in both parchment and ink. Screenshots to Rob
   before anything goes live, because the look is a visual call.
2. **Client waits.** Journey tabs (and swap `min-h-dvh` for the real-shape
   skeleton), the four flows, the four maps, mini-reader, look it up,
   deck-card and all-marks. Replace page-level `<Loading>` uses. The
   inline ones in look it up become `SkVerses`.
3. **Route files.** One `loading.tsx` per route folder above, each returning its
   organism. Check that no layout reads runtime data outside `<Suspense>`
   (Cache Components would fail the build).
4. **Measure.** A light Playwright pass with network throttled: CLS and a
   screenshot mid-load on /journey, a book test, /atlas and one chapter. A
   small sample, one tab, never beside a build. Done 2026-12-13, without
   throttling: the numbers are at the top.
5. **Keep it current.** Update the consolidation page ("Loading" group). Any
   new page type gets its organism, or reuses one, in the same commit.

## Open calls for Rob

- ~~Pulse or still?~~ A light pulse, so readers can tell something is happening (Rob, 2026-12-13). Built: opacity 1 to 0.55 over 1.6s, still under reduced motion.
- On static article and index pages, do we want route skeletons at all, or
  only on the pages that really wait (journey, flows, maps, chapter)?
  (Recommend: all, since they are prefetched and cost nothing to readers.)
