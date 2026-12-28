# Third-party licenses

Myrtle's own code is MIT (see `LICENSE`) and its original writing is CC BY 4.0 (see `LICENSE-CONTENT`). This file lists
everything we use that someone else made. The in-site Credits page (M7) is generated from the same list.

CI policy: permissive code (MIT/BSD/Apache-2.0/ISC/0BSD/CC0) and permissive data (public domain, CC0,
CC BY) are fine. CC BY-SA data only in its own folder with share-alike noted. No GPL/AGPL code,
no non-commercial (NC) data.

## Texts and data

| What | Where | License | Credit |
| --- | --- | --- | --- |
| Berean Standard Bible | `data/third-party/bsb/` → `data/bible/bsb/` | Public domain | "Berean Standard Bible" — see `data/third-party/bsb/SOURCE.md` |
| King James Version (1769) | `data/third-party/kjv/` → `data/bible/kjv/` | Public domain (US and most countries); Crown letters patent in the UK | eBible.org / CrossWire Bible Society — see `data/third-party/kjv/SOURCE.md` |
| Natural Earth 1:50m coastline and land | `data/third-party/natural-earth/` → `src/components/home/chart-flourish.generated.ts` | Public domain | Natural Earth (naturalearthdata.com) — see `data/third-party/natural-earth/SOURCE.md` |
| STEPBible TIPNR (names and every verse they appear in) | `data/third-party/stepbible-tipnr/` → `data/names/` | CC BY 4.0 | STEPBible.org (Tyndale House, Cambridge) — see `data/third-party/stepbible-tipnr/SOURCE.md` |
| OpenBible.info Bible Geocoding Data (ancient places) | `data/third-party/openbible-geocoding/` → `data/names/entities.json` | CC BY 4.0 | OpenBible.info — see `data/third-party/openbible-geocoding/SOURCE.md` |
| OpenBible.info cross-references | `data/third-party/openbible-crossrefs/` → `data/xrefs/` | CC BY 4.0 | OpenBible.info — see `data/third-party/openbible-crossrefs/SOURCE.md` |

## Fonts (self-hosted via `next/font`)

| Font | License |
| --- | --- |
| EB Garamond (Georg Duffner, Octavio Pardo) | SIL Open Font License 1.1 |
| IM Fell English and IM FELL French Canon (Igino Marini) | SIL Open Font License 1.1 |
| Geist and Geist Mono (Vercel) | SIL Open Font License 1.1 |
| Atkinson Hyperlegible Next (Braille Institute) | SIL Open Font License 1.1 |

## Code (runtime dependencies)

| Package | License |
| --- | --- |
| next, react, react-dom | MIT |
| bible-passage-reference-parser (OpenBible.info, Stephen Smith) | MIT |
| zod, clsx, tailwind-merge, server-only | MIT |
| lucide-react | ISC |
| maplibre-gl (the Atlas map) | BSD-3-Clause |
| @vercel/analytics (cookieless page counts) | MIT |
| @vercel/speed-insights (page speed from real visits) | Apache-2.0 |
| @supabase/supabase-js, with auth-js, postgrest-js, realtime-js, storage-js, functions-js and phoenix (Myrtle accounts; loaded only while accounts are on) | MIT |
| tslib (a helper supabase-js pulls in) | 0BSD |

Development tooling (TypeScript, ESLint, Tailwind, Vitest, Playwright, sharp, tsx) is not shipped and is
covered by the automated license check in CI (`npm run check:licenses`).

## Imagery

Portrait tokens in `public/art/` are AI-assisted illustrations made for Myrtle (see `docs/ILLUSTRATION_GUIDE.md`
and `content/art/portraits.json`); they are labelled "illustration" in the UI and are never presented as
historical likenesses.

- **Google's "G" mark** (`src/components/account/google-g.png`), on the Continue with Google button. A trademark of Google LLC,
  from its Sign in with Google assets, used unchanged under Google's branding guidelines; not under Myrtle's licences.

## Packages pulled in by Next.js

These come with `next` and are covered by reviewed exceptions in `scripts/check/licenses.ts`:

- **caniuse-lite**, browser-support data. © Alexis Deveria and contributors, CC BY 4.0. Next.js uses it at build time.
- **@img/sharp-libvips-\*** and **@img/sharp-wasm32**. libvips is LGPL-3.0-or-later. These are prebuilt binaries for Next's optional image optimiser. They are shipped as a separate library and loaded at run time, and they are not modified.

## Maps and place data

- **Map tiles**: OpenFreeMap (free, no key), built on OpenMapTiles (BSD-3-Clause code, CC BY 4.0 schema) and
  OpenStreetMap data, © OpenStreetMap contributors, ODbL 1.0. Credited on the map itself.
- **Place coordinates**: OpenBible.info Bible Geocoding Data, CC BY 4.0
  (github.com/openbibleinfo/Bible-Geocoding-Data). Credited on the map and listed in `content/sources.json`.
  Myrtle maps OpenBible's confidence scores onto its own certain / likely / uncertain scale.
