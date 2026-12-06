# Progress

_Last updated 2026-12-05. M1 and the design-system redesign are approved; M2 is in progress._

## Done in M1

| Area | What | Where |
| --- | --- | --- |
| Design tokens | Four themes: Parchment, Ink, and a high-contrast version of each. Gold is used only for the logo flower and illuminated initials. Contrast is tested | `src/styles/tokens.css`, `tokens.test.ts` |
| Typography tokens | 7 size steps, leading, measure, faces (serif, legible, sans), scripture face, alignment, drop caps. Set with `data-read-*` attributes for the M2 panel | `src/app/globals.css`, `/design` → Reading tokens |
| Logo | Final marks: the full mark is the drop-cap composition and the small mark is "Apex". The M is outlined from the font, and the flower is dark gold on Ink. `npm run brand` exports `public/brand/*.svg`, `favicon.ico`, `icon.svg` (follows light/dark) and `apple-icon.png` | `src/components/myrtle/brand.tsx`, `scripts/assets/brand-icons.ts` |
| /design page | Brand marks, palette, type, drop caps (plain and illuminated), and every shared component with the real portraits: entity chips, idea card, quote block, certainty badges, sources list, map pin, locked and unlocked journey stations, quiz choice, collection shelf | `src/app/design/` (dev only) |
| App shell | Header with the four doors and My Journey, theme toggle, story ribbon, footer, skip link, home page, placeholder pages for each door | `src/app/(site)/`, `src/components/shell/` |
| Bible text | BSB and KJV imported from the official downloads (31,102 verses each), plus a checksummed, reproducible import | `data/bible/`, `scripts/import-bible.ts` |
| References | Parse, validate, expand and format references. Look up passages. Check quotes verbatim | `src/lib/bible/` |
| Content schema | Claims with certainty levels and sources, knowledge-graph tags, entities, books, arcs, key ideas, quizzes, portraits | `src/lib/content/schema.ts` |
| Validators | References, verbatim quotes, unique ids, links that resolve, certainty rules, style lint. Each rule has a test with a bad fixture | `scripts/validate/`, `npm run validate` |
| CI | Format, lint, typecheck, tests, validate, licenses and build; gitleaks over the full history; weekly dead-link check | `.github/workflows/` |
| Hooks | gitleaks pre-commit hook (`npm run hooks` once per clone) | `.githooks/pre-commit` |
| Docs | Style guide, decisions, third-party licenses | `docs/STYLE_GUIDE.md`, `docs/DECISIONS.md`, `THIRD_PARTY_LICENSES.md` |
| Hero scenes | All 10 scenes processed so their brushed edges fade into either theme. Opening screen on `/`: Abraham and the Sermon on the Mount crossfade with a slow Ken Burns behind the wordmark and "Guide me / Let me explore", with a Pause button and a still for reduced motion. On `/design`: the opening screen, an era-header band crop, and all 10 scenes in both themes | `content/art/scenes.json`, `scripts/assets/process-scenes.ts`, `src/components/myrtle/{scene,opening-scenes}.tsx` |
| About our sources | The five labels with examples and requirements, a worked "How do we know?" example, the citation policy, the Bible texts | `/about/sources` |

`npm run check` runs everything CI runs except the build. As of this commit: 101 tests pass, 0 validator errors, 0 license problems, and the build is clean.

## Done after M1: design system v1 (approved 2026-12-05)

| Area | What | Where |
| --- | --- | --- |
| Tokens | CSS and Tailwind theme generated from `docs/design-system/tokens.json`; stale-file test | `npm run tokens`, `src/styles/design-tokens.css` |
| Home | Hero (5/12 text, 7/12 rotating scene), Path card beside one Did you know? card, drop-cap intro, four preview doors | `src/app/(site)/page.tsx`, `src/components/home/` |
| Nav | Icons, hover hairline, My Journey as the ink CTA pill | `src/components/shell/nav-links.tsx` |
| Background decoration | Map band removed. Hero-only engraved chart flourish (Natural Earth eastern Mediterranean, compass rose, rhumb lines, "Mare Internum"), parchment grain (6%), sprig and ruled-heading dividers | `src/components/home/chart-flourish.tsx`, `npm run art:chart`, `src/components/myrtle/ornament.tsx`, `--grain` |
| Did you know? | New content type with validator checks | `content/did-you-know/` |
| Quiz checker | Claude Opus 5.5 checks each quiz answer against the BSB text of its `ref`; reports per book, a human decision for every question, cached re-runs, `--dry-run` cost estimate. Built and tested with a fake client; not run against the API yet (needs Rob's go-ahead: about $8.50 for all 262 questions) | `scripts/validate/quiz-llm.ts`, `npm run validate:quizzes`, `npm run quiz:decide`, `reports/quiz-llm/` |
| Then & Now in reading | Inline chips with a popover in idea prose (first mention per idea), `/reference/[id]` pages, a Did-you-know footer on idea pages chosen by passages and tags, dismissals remembered | `src/lib/then-now.ts`, `src/components/myrtle/then-now-chip.tsx`, `src/app/(site)/reference/[id]/`, `src/lib/did-you-know.ts` |
| Progress and journey (M2, draft) | Progress store in the browser with export and import; idea reads credited after 20 seconds; idea and book quizzes with feedback and passage; XP, 17 stations, streaks, 9 awards, review schedule; `/journey` page; quiet celebrations | `src/lib/progress/`, `src/components/progress/`, `/journey`, `content/journey/` |
| Idea cards (draft) | Each idea reads as cards: one per paragraph (first keeps the drop cap), each quote on its own card, then "Go further" (Where to read, Go deeper, Evidence). A swipeable deck with Previous / Next, "3 of 6" and arrow keys under md and in the Paged layout; a stack of cards otherwise. Up to 4 painted tiles per idea from `content/art/cards.json` (none yet), else a tagged portrait, never the same image twice. Reusable by the Path engine; specimens on `/design` | `src/components/myrtle/{idea-cards,card-deck}.tsx`, `src/lib/{idea-cards,card-art}.ts`, `content/art/cards.json` |
| Card collection and milestone reviews (draft) | Collectible card faces (art, book and arc, summary, BSB verse, gilt edge 0–3, quiet "Ready for practice" mark) and ruled backs; a Cards shelf on `/journey` grouped by book; a gate note and `/journey/review`, one item at a time with "Try a fresh set" after a sitting below 80%; card and review celebrations (several new cards in one note, an import stays quiet); specimens on `/design` | `src/components/progress/{collectible-card.tsx,moments.ts}`, `src/lib/card-faces.ts`, `src/app/(site)/journey/review/` |
| Path engine (draft) | `/path` lists the 16 pilot sessions by era, marked Done / You are here / Start here from the reader's own records. `/path/[session]` walks seven steps (Where we are, Read with idea cards, See it, Spotlight, Check with the session's quizzes plus up to 3 due questions from earlier sessions and the session's cards, Reflect, Next) under a sticky step nav. Path progress is derived from reads and answers, so anything done elsewhere counts. First-visit choice on home, "How you read" and "The Bible and you" on `/journey`, Continue pill, "Return to Session N" after a detour, a bridge on idea pages, "Go deeper" opened for readers new to the Bible. The validator keeps published sessions on published content and warns about ideas on no path | `src/lib/progress/path.ts`, `src/lib/prefs.ts`, `src/lib/path-return.ts`, `src/lib/content/paths.ts`, `src/components/path/`, `src/app/(site)/path/` |

## Content awaiting review (`status: draft`)

These are seed content written to exercise the validators. All are drafts, so production won't show them.

- `content/books/ruth/book.json`: big idea, context card (author is labelled Tradition; date is labelled Debated, with the traditional and Persian-period positions), 4 arcs.
- `content/books/ruth/ideas/where-you-go.json`: key idea "Loyalty in a foreign land", quoting Ruth 1:16 (BSB).
- People: `ruth`, `naomi`, `boaz`, `david`. Places: `moab`, `bethlehem`. Themes: `loyalty` (hesed), `redemption`.
- `content/sources.json`: 6 sources, each one fetched and read: BSB, KJV, Talmud Bava Batra 14b (Sefaria), My Jewish Learning on Ruth and Shavuot, Jewish Virtual Library on Ruth, and Wikipedia "Book of Ruth" (cited only).

To approve an item, change its `"status"` to `"approved"`, or tell me what to change.

## Needs me (Rob)

The repo is at github.com/rchipman/myrtle (private); CI passed on the first push. Each new clone needs `npm run hooks` once.

1. **Review M1**: `npm run dev`, then open:
   - `/design` to see the art in app context. Check the chips, idea card, map pin, the locked (sepia) vs unlocked (color) journey station, and the plain and illuminated drop caps.
   - `/`, `/about/sources`, and the door pages.
2. **Approve or adjust the draft Ruth content** listed above.
3. **Your uncommitted art.** `docs/ILLUSTRATION_GUIDE.md`, `docs/art/reference/{david-youth,joseph-nazareth,mary-magdalene}-v1.png` and `docs/art/scenes/` are in the working tree, and I haven't changed them. The processed scenes in `public/art/scenes/` are committed; `content/art/scenes.json` points at your source PNGs, so commit those too, or `npm run art:scenes` can't be re-run from a fresh clone. Commit them when ready. If you want them on `/design`, add them to `content/art/portraits.json` and run `npm run art:crop`.
4. **Later (M7):** the Vercel project for myrtle.tinyforestlabs.com and its DNS record. Also the LICENSE files at release.

## Next (M2, after review)

- Pilot content: Genesis, Ruth, Mark and Romans (books, arcs, ideas, quizzes), drafted in batches by subagents and checked by the validators.
- Reading view, quizzes, progress in the browser, XP, the first journey stations, streaks and awards.
- ~~The Path engine, Continue pill and first-visit mode choice.~~ Built as a draft (see above); the "See it" map waits for the Atlas, and era-end reviews on the Path are not wired yet.
- The Reading Settings panel. It drives the `data-read-*` attributes already in place.
- Quiz validator: an LLM-assisted check that each answer is supported by its passage, flagged for human review.
