# Next release: fast pages, and closing the nearly-done rows

Approved by Rob 2026-12-13. The previous release went to main at a32ad038 the
same day. This one works the same way: everything lands on dev, one
`npm run build:main`, then main. Content stays marked draft. At most two
agents at a time (Sonnet for research, Opus for writing, no Fable). Gemini
Flash through Batch only, with a price quote before any spend.

It goes to main once, when both parts are done (Rob, 2026-12-13: the
Vercel release credits are used up, so production releases are limited).
Each piece is pushed to dev as it is finished; dev is not built by Vercel.
To see a change on a real Vercel preview without a release, push a branch
named `preview/<name>`, or put `[preview]` anywhere in a commit message on a
branch other than `dev` (`vercel.json`'s `ignoreCommand`; every other branch
push is skipped, and `dev` never deploys, `[preview]` or not). Each preview
costs a build, so ask for one only when a change needs to be seen live.

Part A is about 2026-12-19 on dev, Part B about 2026-12-23, then one
`npm run build:main` and one release.

## Part A: speed and the small rows

1. **Fast pages** (steps in docs/plans/performance.md):
   1. Measure the first and repeat visit for each page kind on myrtlebible.org.
   2. Profile the slowest pages.
   3. Build small indexes at build time, checked by `npm run validate`.
   4. `"use cache"` on the content loaders.
   5. Stop tracing the whole project into every function.
   6. Cut what the reader downloads: home facts, the hidden second
      translation, fonts, scripts.
   7. Build the popular pages ahead of time again, and put the 60-second
      timeout back.
   8. Add a build check that fails if a page kind gets much slower.

   Target: the MVP row, every page made in under 2 s, the build under
   10 minutes, and Lighthouse 90+ on a phone for home, a chapter and a book
   page. The Lighthouse target may need more than these steps.
2. **Glossary:** the last 38 entries get a summary and a sourced claim
   (Sonnet, draft). Done 2026-12-13, on dev: all 38 were Elsewhere
   civilisations that already had a summary and a fully sourced sheet, so
   each claim is one sentence from its own sheet with that sentence's
   source, picked so its dates agree with the summary above it.
3. **Names in the narrator's voice:** the 71 missing names, a voice batch
   (cost quoted first).
4. **Atlas pin sizes on the other maps** (book pages, era front doors,
   place sheets).

## Part B: content

5. **The 10th path: The Line of David** (Rob, 2026-12-13), from Ruth to
   Jesus in about 12 stops, with sketch prompts for its stops.
6. **CC art for path stops:** 14 of 133 have it today.
7. **Elsewhere in the world:** sheets for the next batch of the 157 events
   still missing one.
8. **Entity paths:** the first 5 of 25, people first.

## Waiting on Rob (not holding the release)

- Read the Genesis and Ruth reflection sets (content/reflections/,
  /design/reflections) before the other 64 books are written.
- The look for the testament and whole-Bible awards.
- The deep-dive format, set together.
- The tier metal colours (/design/consolidation, "Tier diamonds and metals").
- The 58 new stand-in faces (/generated-art, stand-in medallions).
- Draft PRs 1 and 2: close or merge.
- Turn on Speed Insights in the Vercel dashboard.
- Donations, for the Keep Myrtle free page.

## Not in this release

Beyond (paths and debates), Worlds, real faces, the scholarly rigor pass,
accounts, and one sheets beyond those the entity paths need.
