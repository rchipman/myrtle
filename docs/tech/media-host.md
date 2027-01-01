---
kind: tech
summary: How art and audio move to the media host (Cloudflare R2), for a builder about to change it.
---

# The media host

Myrtle's art (`public/art`, about 670 MB) and its own audio (`public/audio`:
sound beds, path narration, names, about 310 MB) can be served from a
Cloudflare R2 bucket at media.myrtlebible.org instead of Vercel. R2 charges
nothing for downloads, so a busy month costs the same as a quiet one
(media-to-r2, Rob 2026-12-20). One setting switches it; empty, everything is
served from Vercel as before.

## Files

- `src/lib/media.ts`: `MEDIA_BASE` from `NEXT_PUBLIC_MEDIA_BASE`, and
  `mediaUrl(path)`, which puts the host on `/art/...` and `/audio/...` paths
  and leaves every other URL alone.
- `src/components/myrtle/media-image.tsx`: next/image with the host on.
  Every picture imports Image from here; eslint refuses `next/image`
  anywhere else.
- `src/lib/art-bg.ts`: CSS backgrounds through the resizer, the same way.
- `next.config.ts`: with a host set, the resizer may fetch from it
  (`remotePatterns`), the CSP allows it for images and media, and `/art/*`
  and `/audio/*` on the site redirect (307) to it.
- `.env.production`: the committed setting (public, never a secret).
- `scripts/media/sync-r2.mjs` and `scripts/media/r2.mjs`: `npm run
  media:sync` uploads new and changed files, purges replaced ones from
  Cloudflare's cache, never deletes. `scripts/build-main.sh` runs it twice:
  `--new-only` before the build (files no live page uses yet), then whole
  once every check has passed, so a failed release never changes what
  readers get. Purges still owed after a run that stopped part way are kept
  in the data root (`media-purge-pending.json`) and sent next time. A run
  (not `--dry-run`) stops when `public/art` or `public/audio` is not as
  committed: a changed or untracked file (ignored ones too, as the shared
  exclude hides them) or a slim worktree's link to another checkout, so no
  other job's unfinished take reaches the live site (release-2-review-code).

## How it works

1. Content and code keep site paths (`/art/books/ruth/hero.webp`), so the
   schema, the hero's book-art check and the AI-art filter in `globals.css`
   read them as before. The host goes on only where a file is fetched.
2. Pictures still go through Vercel's resizer (`/_next/image`): it fetches
   the original from R2 once, then serves the same AVIF and WebP sizes as
   before, so page speed is unchanged. A resized copy is kept 31 days, at
   Vercel and in the browser (`minimumCacheTTL` in `next.config.ts`), since
   each one asked for after that is billed again; so a redrawn picture takes
   a new file name (`scripts/check/art-redraw.mjs`), and for one replaced in
   place `media:sync` deletes Vercel's copies (`vercel cache
   dangerously-delete --srcimg`), and one it can't clear stays owed. The originals never leave Vercel's
   edge again; only the small resized copies do.
3. Audio players (`sound-bed.ts`, `read-along.tsx`, `stop-narrator.tsx`,
   `mini-reader.tsx`, `quote-block.tsx`, `say-name.tsx`, `sound-library.tsx`,
   the narrators picker) and the few plain `<img>`s call `mediaUrl`. Sound
   beds run through Web Audio (`crossOrigin = "anonymous"`), so the bucket
   needs CORS rules: `npm run media:sync -- --setup` sets them.
4. Anything missed (an old cached page, a link from another site) asks
   Vercel for `/art/...` and is redirected, so Vercel serves no media bytes.
5. File names aren't content-hashed (an art pass overwrites in place), so
   objects carry `Cache-Control: public, max-age=86400,
   stale-while-revalidate=604800`, and the sync purges each replaced file's
   URL. Narrator clips are asked for as `<src>?v=<v>`, where `v` is the
   start of the audio's git blob id (`data/audio/narration/*.json`, set by
   `narrate.mjs`, `clip-tails.mjs` and `scripts/audio/clip-versions.mjs`,
   checked in pre-commit), so a new take of the same words is a new URL that
   no cache holds.

The sign-in emails load four pictures from the host too, by full address:
`public/art/email`, made by `npm run art:email` with the dev server up (account-email-wording). They
must be uploaded before the templates that name them are pushed to the hosted
project. An inbox sends no Referer or its own; one that sends its own is
refused by the guard and shows the email without pictures. Keep old files: an
email already sent still asks for them.

## Turning it on

Secrets go in `.env` in the main checkout (git ignores it): `R2_ACCOUNT_ID`,
`R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, and for the purge
`CF_ZONE_ID`, `CF_API_TOKEN`. Then `npm run media:sync -- --setup` (CORS
and the first upload, about 1 GB; it runs with the host still off), check a
file at the host, set
`NEXT_PUBLIC_MEDIA_BASE=https://media.myrtlebible.org` in `.env.production`,
and release as usual. `build:main` refuses to go on if the host is set and
the keys are missing.

It is on (2026-12-22): the bucket is `myrtle-media` on TFL's Cloudflare
account, with the custom domain media.myrtlebible.org on the
myrtlebible.org zone. Its S3 keys come from the `myrtle-media` API token
itself (the access key is the token's id from `/user/tokens/verify`, the
secret the SHA-256 of the token), so renewing the token (cf-token-renew)
means renewing both lines in `.env`. A plan with nothing to upload
(`media:sync -- --dry-run`) is the byte check: each file's MD5 is compared
with its object's ETag.

## The readings mirror

The Bible readings (Bob Souer's BSB and openbible.com's other voices,
LibriVox's KJV on archive.org, all public domain) play from the media host
too (readings-mirror-r2, on since 2026-12-30), so a busy month never leans on
those sites.

- `scripts/media/mirror-readings.mjs` (`npm run media:mirror-readings`)
  finds every reading URL in `data/audio` (about 2,000 files) and copies
  each once to `readings/<host><path>` in the bucket (`.m4a` where the source
  has `.mp3`), with its source URL
  and licence note as object metadata, two downloads at a time from each
  site; a file the bucket has is skipped (`--redo` copies it again), so a
  stopped run just starts again. Needs ffmpeg with Apple's AAC encoder
  (`aac_at`), so it runs on a Mac. A long
  copy takes `--encoders 2`: at half the cores, its default, it held up
  every queued build on the Mac.
- Each copy is re-encoded on the way: 48 kbps mono AAC at 44.1 kHz, at the
  narrator's -17.5 LUFS (`ebur128` measures, `loudnorm` makes it; true peak
  -1.5 dBTP). A copy more than 1 LU off, held down by a loud peak, is made
  once more, aimed higher, and refused if it is still off. A run that leaves
  the bucket over 8 GB fails. The settings and the measured loudness are on the
  object. The word timings don't change: a copy lines up with its source.
  `node scripts/audio/reader-loudness.mjs --mirror` measures each voice's
  copies against the narrator.
- With the mirror on every reading is level already, so `readerGainDb`
  (`src/lib/content/narrators.ts`) is 0: no gain node, and the narrator's
  clips play at full beside a reading. Off, the per-voice gains apply.
- `NEXT_PUBLIC_READINGS_MIRROR=1` (its own switch in `.env.production`, on
  only with a media host) makes `mediaUrl` in `src/lib/media.ts` map those
  URLs to the copies. Every reading player already calls it.
- No file goes missing instead of falling back at play time: while the
  mirror is on, `build:main` runs `media:mirror-readings --if-on` before the
  build, copying any new reading, and stops the release if one can't be
  copied. A runtime fallback was tried and dropped (Codex on 4723f686): each
  player has its own error, seek and play-promise handling, and a swapped
  source broke them. The host being down is media-fail-soft's job.
- The credits keep naming the sources (they read the data's `source`, not
  the URL). While the mirror is on, `next.config.ts` leaves openbible.com and
  archive.org out of the CSP's media-src; `scripts/check/pages.json`'s hosts
  leave them out too. Turning it off means putting them back there.

## The guard

`scripts/media/guard.mjs` (`npm run media:guard`, media-bot-guard) puts two
rules on the Cloudflare zone, scoped to the media host and named
`myrtle-media: ...` so a rerun replaces only them:

- Other sites' embeds are refused: a Referer that is set and isn't one of
  Myrtle's origins (`scripts/media/origins.mjs`, the same list the bucket's
  CORS rules use; `MEDIA_EXTRA_ORIGINS` adds the hub's review copy) is
  blocked. An empty Referer passes, since Vercel's resizer sends none.
- Audio is rate-limited per visitor: 120 requests in 10 seconds from one
  address (the Free plan's only window) blocks it for 10 seconds. Art is
  left out, since the resizer's few addresses fetch for every reader. The
  Free plan lets a rate limit read only the path, so it matches `/audio/`
  zone-wide; that is the media host alone while myrtlebible.org and www
  stay DNS-only (grey cloud). Proxying them would put the site's own
  `/audio/` redirects under it too.

Bot Fight Mode stays off: on the Free plan nothing can exempt the resizer
from its challenge. The token needs Zone WAF Edit as well as Cache Purge.

Applied 2026-12-22. `MEDIA_EXTRA_ORIGINS` in `.env` lists the hub's review
copy (localhost and 127.0.0.1 on port 3100, and its tailnet name on 3543
for the phone), since that copy is a production build and fetches from the
host; rerun `media:guard` and `media:sync -- --setup` (CORS) whenever the
list changes. Checked then: a Referer from another site gets 403 while
Myrtle's, none and the review copy's pass; a loop on one audio file gets
429 after about 120 requests (0.4 s) and is let go 10 s later; a normal
session (the board's beds, a narrated stop, a chapter read aloud, an idea)
made 11 requests in 71 s, at most 4 in any 10 s, none refused.

## When the host fails

If the host is down, blocked or capped, pages keep working
(media-fail-soft):

- Pictures: `MediaImage` renders `FailSoftImage`
  (`src/components/myrtle/fail-soft-image.tsx`), which marks a picture that
  can't load `data-failed` once it has mounted (next/image replays an error
  from before hydration when given an onError). Plain `<img>`s are marked by
  the boot script, `mediaBootScript` in `src/lib/media.ts`, queued until
  `MediaFailSoft` (shell/) has mounted, since an attribute React didn't
  render is a hydration mismatch. `globals.css` ("Media fail soft") shows
  the hatched picture-to-come slot in their place.
  The same component marks a picture that loaded `data-loaded`, which takes
  away the skeleton (`SkPicture`) shown in its frame until then.
- Listening: with a host set, the boot script loads one small picture from
  it (`MEDIA_PROBE`, with an hourly query so a cached copy can't hide an
  outage). A picture, not a fetch, so neither CORS nor the CSP's
  connect-src applies. If it fails, `<html data-listening="resting">` hides
  every control marked `data-listen` and shows `ListeningResting` in their
  place. Mark a new control for audio from the host with `data-listen`
  (`onMediaHost(src)` says whether a URL is); readings from openbible.com
  and archive.org keep playing.
- To see it: run the dev server with `NEXT_PUBLIC_MEDIA_BASE` on a closed
  port (`http://127.0.0.1:9`), and `NEXT_PUBLIC_READINGS_MIRROR=1` to see
  the reader's note.

## Changing it

- A new player or plain `<img>` for our own media: pass its src through
  `mediaUrl`. A new hand-written `/_next/image?url=` URL in CSS would skip
  the host: build it with `artBg` and set it as a variable, as the shelf's
  spines do (`bookshelf.tsx` SPINE_ART).
- A new kind of file under `public/art` or `public/audio` needs its type in
  `TYPES` in `sync-r2.mjs`, or the sync skips it with a warning.
- Narrator clips re-shaped in place (`npm run audio:clip-tails`, which cut
  the voice model's static off every clip on 2026-12-21) are replaced files:
  once the host is on, the sync uploads and purges them like any other.
- `data/audio/voicing-sent.jsonl` is not media either: each batch as it was
  sent and the lines it holds, so `narrate.mjs submit` never pays twice.
- `data/audio/voicing-ledger.jsonl` is not media: it is the record of every
  voicing run and what it cost (`npm run audio:ledger`), kept in git and
  never synced. `data/art/picture-ledger.jsonl` is the same for pictures.
- The sync reads its settings in Next.js's order (`ENV_FILES`: the
  environment, `.env.production.local`, `.env.local`, `.env.production`,
  `.env`), so it agrees with the build about whether the host is on.
- To check locally, serve the main checkout's `public/` on
  `http://127.0.0.1:<port>` with CORS and start dev with
  `NEXT_PUBLIC_MEDIA_BASE` set to it (http is allowed for 127.0.0.1 only).
- Tests: `src/lib/media.test.ts`, `scripts/media/r2.test.ts` (signing
  against AWS's published example), `scripts/media/sync-r2.test.ts`.
