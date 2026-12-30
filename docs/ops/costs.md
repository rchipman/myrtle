---
kind: brief
summary: Every service that could bill Myrtle, its cap, its alert and who sees it, so a busy month never brings a surprise bill.
status: current
---

# No surprise bills: caps and alerts

Every partner that could charge for Myrtle, what stops the bill growing, and
who hears first. Rob set the rule on 2026-12-20: never be blindsided by a bill
for thousands of dollars. The answer is a hard cap where the service has one,
a free plan that stops rather than bills where it doesn't, and every billing
alert in Rob's email on his phone. Account details (ids, logins) live in the
company folder's accounts sheet, not here: this repo is public.

## Key facts

- **What:** the cost guard for Myrtle's hosting, media, email, accounts and AI
  tools.
- **Who for:** Rob, and any builder adding a service.
- **Where:** each service's billing page; the accounts sheet in
  `~/Projects/tfl/product/myrtle/accounts.md`.
- **Owner:** Rob. A new paid service is his call and gets its line here in the
  same commit that starts using it.

## Each partner

**Vercel (hosting, image resizing, analytics).** Pro team, shared with
tinyforestlabs.com. Budget $100 a month on metered spend, emails at 50, 75 and
100 percent, and production deployments pause at 100 percent (set by Rob
2026-12-20). Pausing takes every project on the team offline, Myrtle and
tinyforestlabs.com both, until Rob raises the budget or the month turns. Alerts
go to the team owner's email. Webhook off (the hub isn't reachable from the
internet). Revisit the $100 before Lent once media-to-r2 is live. Vercel then
serves pages and the resized pictures (its resizer still fetches each original
from R2 and delivers the AVIF and WebP copies, billed per resize and per GB),
but no audio and no originals; a viral month of pages and pictures could pass
it.

**Cloudflare (DNS and the R2 media bucket, once media-to-r2 is on).** DNS on
the Free plan, which has no usage bill. R2 charges for storage past its free
10 GB and for requests past the free monthly counts, never for downloads.
Myrtle's art, audio and mirrored readings come to about 11 GB, so cents a
month. R2 has no spend cap: what holds it is that downloads are free and
media-bot-guard, which has two gaps worth knowing. Its rate limit covers
`/audio/` only, not `/readings/` (the mirrored Bible readings) or art, and its
embedding rule lets a request with no Referer through (Vercel's resizer sends
none), so a bot calling the host directly is held only by the free monthly
request counts and then by R2's per-million-request price. Watch R2's request
count in the Cloudflare dashboard after Lent's first week.
Billing emails go to the TFL Cloudflare account's email.

**Supabase (accounts, when account-signin is turned on).** The project is Myrtle
(yzgllgdolbeewuubreds) on the free plan, which has no bill at all but pauses
after about a week idle: Restore project in its dashboard wakes it. Once accounts
are on, the daily idle-account sweep queries it, which should keep it awake. Pro
($25 a month) when accounts open to the public, with the spend cap left on (the
default), so going past a quota slows or stops the service instead of billing
more. Billing emails to Rob.

**Resend (sign-in emails, through Supabase).** Free plan until volume says
otherwise: sending stops at the plan's limit, nothing is billed. Moving to a
paid plan is Rob's call. The daily idle-account sweep (account-idle-delete)
sends its warnings through Resend's API too, at most 50 a day.

**Google AI Studio (Gemini art and narration).** Used from Rob's Mac only, never
by the site, so readers can't run it up. Batch and Flash only (images never
Pro). Two things hold it:

- **Our own budget: $50 in all from 2026-12-27**, pictures and voice together,
  until Rob sets a new one. `npm run gemini:budget` prints what is spent and
  left. Every paid request goes through `scripts/gemini/budget.mjs`, which
  refuses a run that would pass the limit before it sends anything, unless
  `--rob-ok` carries Rob's words. Prices, with their dates and source, are in
  `scripts/gemini/prices.mjs`; the voice price doubles on 2027-01-01.
- **AI Studio's monthly spend cap**, set per project on its Spend page
  (aistudio.google.com/spend). It stops requests, but about ten minutes late,
  and a batch already running can go past it. Google calls it experimental.

Google Cloud billing has the real bill; its budgets only alert.

**GitHub, Zoho Mail, the domains.** GitHub is free for a public repo, Actions
included. Zoho Mail is on its free plan. myrtlebible.org and .com renew through
Vercel once a year (next 2027-12-10), billed to the team's card.

**No account, no bill.** openbible.com and archive.org (only the copying: the
readings play from the mirror), OpenFreeMap (maps), Wikimedia Commons (paintings).

## What it does not cover

- Donations (Ko-fi) are money in, not a bill; they live on the Keep Myrtle free
  page.
- If a cap is hit, the site should stay up and read without sound or pictures:
  that is media-fail-soft (Launch), not built yet.

## Read next

- `docs/tech/media-host.md`: the media host and its guard.
- `docs/plans/apps-and-accounts.md`: accounts and their cost.
