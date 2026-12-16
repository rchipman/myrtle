# Keeping pages fast

What Myrtle's fast-pages work taught (2026-12-10 to 12-14), for any TFL web
app. The kit's speed check (check:speed) holds the result; this page is how
to get there and stay there.

## The lines

- Every page kind answers, and none takes over 1.8 s to make from scratch
  (web.dev's line for a poor time to first byte). The check fails past it,
  and no baseline or setting loosens it.
- Aim for under 1 s for most kinds and under 0.5 s from the cache.
- Inside the line, the baseline guards against drift: a kind more than half
  again slower than its baseline (and at least 250 ms) fails the check.
  Accept a change on purpose with `npm run check:speed -- --update`.

## Measure before you fix

1. Time a production build, not dev: `next build`, then `next start`, one
   request at a time, to pages nobody has opened since the start. Dev mode
   and cached pages both lie.
2. Note the first page after a start apart from the rest: it pays for
   loading the content and the server code.
3. Profile the slow ones with Node's CPU profiler
   (`node --cpu-prof node_modules/.bin/next start`), open a few cold pages,
   stop the server and read the profile in Chrome's DevTools. Fix the top
   few frames; measure again; write the before and after down.
4. On the host, compare: Myrtle's on-demand pages took 2 to 3 times as long
   on Vercel as on a laptop. Leave room.

## Where the time went, and the fix for each

- **The same work again on every page.** A parser or lookup called for the
  same input in every list (Myrtle's scripture reference parser was half of
  all server time). Keep each result in a map the first time.
- **Shared lists rebuilt per request.** The book list, a catalog, an index
  of every item: work them out once per content load, share them, and
  freeze them so no page can change them for the next.
- **Per-request work done three times.** When one request needs the same
  derived value in several components, wrap it in React's `cache` so it is
  made once per request.
- **Layouts that build everything to read one field.** A layout that builds
  every card only to read their ids: give it a light map of just what it
  reads.
- **Reading and checking all the content on a cold start.** Read and check
  it once before the build into one snapshot file the server loads; the
  build stops on a content error, and dev and tests still load live.
- **File reads that trace the whole project.** A path built from
  `process.cwd()` and a variable makes the bundler copy the whole repo into
  every server function. Write the folder out in full so it traces only
  that, and check the build's warnings and the functions' size.
- **Too few pages made ahead.** Once pages are fast, build the popular ones
  at build time (book pages, first chapters, front doors) and drop any long
  page timeout.

## What the reader downloads

- Measure the HTML, the JavaScript and the first picture on the pages
  people open most. Lighthouse on mobile, three runs, for the score.
- Data for the browser that most readers never use (map details, a
  carousel's whole deck) goes to a prerendered route fetched when idle or on
  open, not into the page.
- Big client code that shows only now and then (celebrations, maps, audio)
  loads when it is due (`next/dynamic`, or when it scrolls near).
- Watch what server-only code leaks into the browser through one small
  import; move the small thing it needed to its own module.
- Preload only the fonts the first screen uses, and fetch the first big
  picture first (fetchPriority high, not lazy).

## Keep it

- check:speed runs in the release build, after `next build`, with one page
  per kind listed in its speed.json. Add a kind when the app gains one.
- Every run goes to the speed log with the build time; read it when a
  release feels slow.

## In Myrtle

- The full story with every number, step by step: `docs/plans/performance.md`.
- The page kinds the check opens and its baseline: `scripts/check/speed.json`
  and `scripts/check/speed-baseline.json`; the log is in the studio
  (products/myrtle/logs/speed-log.jsonl).
- The content snapshot read at start: `scripts/content/snapshot.ts`, run as
  the prebuild step.
- The pages made ahead of time: `src/lib/prerender.ts`.
