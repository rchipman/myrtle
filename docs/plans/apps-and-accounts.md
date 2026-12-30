# Apps, accounts, ratings and support

Rob, 2026-12-06, in one conversation: ratings on our own writing ("if you
rate 3 or higher in stars it accepts it but if it's 2 or lower gives you tags
you can select for your reason"), WCAG 2.1 AA stretching to AAA "without
impacting the UX, maybe an accessibility mode", Supabase for "user auth,
progress, notes, and ratings", a way to support Myrtle, and a mobile app,
later (Rob deferred Tauri or Expo to Claude: "it can be later anyway").

Order, cheapest and most useful first. Each step stands on its own.

## 1. Ratings (needs the Supabase project)

- At the end of a Path step or idea, sometimes (about one in three, never
  twice running), never blocking Continue, dismissed in one tap.
- One row of five stars. 1–2 asks why: Something's inaccurate, Hard to follow,
  A view is missing, Too long, Typo or broken link, then "Tell us more" opens
  /report filled in. 3 is saved as it is. 4–5 offers: Clear, Learned something
  new, Well sourced, Fair to different views, Good pictures.
- Our writing only (ideas, Beyond, Path steps), never Bible text.
- Anonymous: page, stars, tags, date. No account, no IP kept, a per-browser
  rate limit. Works on Supabase's free tier.

## 2. Accessibility

- Target WCAG 2.2 AA (a superset of 2.1). Add axe-core scans of the main pages
  to `npm run check` (Playwright is installed), fix what they find, a manual
  keyboard and VoiceOver pass, and an accessibility statement page.
- AAA as an "Accessible reading" switch in the Aa panel, a conforming
  alternate version: 7:1 contrast, the legible face, relaxed leading, left
  aligned, no drop caps, no motion, parallax or faint backdrops, 44px targets,
  underlined links, nothing timed. Everyone else keeps today's design. Not
  site-wide AAA: some criteria (lower-secondary reading level) cannot hold
  for Scripture quotes, and W3C advises against it as a blanket policy.

## 3. Installable web app

A web app manifest, icons and a service worker: Myrtle installs to the home
screen and reads offline (Bible text, ideas, progress). This is also the
groundwork the Tauri app needs.

## 4. Optional accounts and sync (Supabase)

- Accounts stay optional: everything keeps working in the browser as now;
  signing in syncs progress, notes, highlights and settings across devices.
  The export and import format is the sync format.
- Row-level security: a reader reads and writes only their own rows.
- Before launch: a privacy page, download my data, delete my account.
- **Before the switch goes on** (`NEXT_PUBLIC_ACCOUNTS`, `1` or `invite`, in
  any deployed environment), every line here is checked:
  - [x] Deleting an account and signing in again keeps this browser's
        progress, and readers who share a browser each get theirs back
        (accounts-review-fixes; held by
        `src/lib/account/shared-browser.test.ts`).
  - [x] The hosted Supabase project has **Confirm email** on (Authentication,
        Sign In / Providers, Email), as `enable_confirmations = true` in
        `supabase/config.toml` says. Off, someone could sign up with a
        reader's address and a password first and keep a way in. Held by
        `npm run check:db:live` (2026-12-30).
  - [x] Supabase's advisors and the live schema compare pass on the hosted
        project (docs/plans/supabase-check.md): `npm run check:db:live`,
        2026-12-30. Run it again after any migration is pushed.
- Cost: the free tier pauses a project after a week idle and has no backups,
  so Pro ($25 a month) when accounts open to the public. The free plan allows
  two active projects and Attic and Woodshed may already hold both: Rob
  decides between Pro, pausing one, or Neon.

## 5. Mobile, later: Tauri 2 first, Expo as the fallback

- The same web code in Tauri's iOS and Android shells, as Understory uses on
  desktop. Not the live site in a frame (App Store guideline 4.2, and no
  offline).
- Next's static export does not support Cache Components
  (node_modules/next/dist/docs/app/guides/static-exports.md). So: a second,
  app-only build with `output: "export"` and `cacheComponents` off, every
  dynamic route fully listed by `generateStaticParams`, a local image loader,
  and content read from the app bundle. The website build stays as it is.
- Native pieces: share, notifications, in-app purchase for support (Apple
  requires it for tips inside an iOS app), safe areas, back gesture, and
  performance on phones for the Atlas and parallax.
- Why Tauri first: it reuses the web code, design and accessibility work and
  Understory already uses it. If an export build fails App Store review or
  feels poor on a real phone, fall back to Expo (Attic's stack): 6 to 10 weeks.
- Roughly 2 to 4 weeks. Apple Developer ($99 a year, likely held for Attic)
  and Google Play ($25 once).

## Support

GitHub Sponsors on the public repo, and Ko-fi (or Buy Me a Coffee) for
readers without GitHub, with a quiet "Keep Myrtle free" line on How we built
this and in the footer saying what the money pays for. Worded as support, not
donation: Tiny Forest Labs is a business. Rob creates the accounts.
