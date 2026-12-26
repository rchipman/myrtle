#!/bin/sh
# The production build, run here before main moves (see .githooks/pre-push).
# On success it records the commit, so the hook lets main go to it.
set -e
# The sitemap's lastmod dates come from git, which Vercel's shallow clone
# lacks: refresh them here on the full history and commit them when they moved
# (seo-sitemap-split, 2026-12-18); the first commit days give datePublished
# (seo-titles-round-2). An untracked published.json is added the first time.
node scripts/content/lastmod.mjs
git add data/lastmod.json data/published.json
if ! git diff --cached --quiet -- data/lastmod.json data/published.json; then
  # The commit-msg check wants a docs line: atlas-data.md covers all of data/.
  git commit --quiet -m "Content dates refreshed for the release (data/lastmod.json, data/published.json, build:main)" -m "docs: no change, only regenerated dates; scripts/content/lastmod.mjs says how they are made" -- data/lastmod.json data/published.json
fi
sha=$(git rev-parse HEAD)
# The status must move with each release: mark what shipped, list what's next
# (Rob, 2026-12-13). It lives in the studio repo now (Rob, 2026-12-14), so the
# release stops unless status.yaml there was committed after main's last commit.
git fetch --quiet origin main || true
STATUS_DIR="$HOME/Dev/studio/products/myrtle"
main_at=$(git log -1 --format=%ct origin/main 2>/dev/null || echo 0)
status_at=$(git -C "$STATUS_DIR" log -1 --format=%ct -- status.yaml 2>/dev/null || echo 0)
if [ "${status_at:-0}" -le "$main_at" ]; then
  echo "build:main stopped: Myrtle's status is unchanged since main." >&2
  echo "In $STATUS_DIR/status.yaml, mark what shipped (state: done, done: date) and what is next, commit it in the studio repo, then run this again." >&2
  exit 1
fi
# No known high or critical holes, no new copyleft or unknown licence.
npm run -s check:deps
npm run -s check:tests
# Readers kept apart, the database advisor, query speed (tfl-kit-db).
npm run -s check:db
# New art and audio up to the media host before the build that points at it
# (media-to-r2); nothing to do while NEXT_PUBLIC_MEDIA_BASE is empty. Files
# the live site already uses are replaced only after every check below.
npm run -s media:sync -- --new-only
# With the readings mirror on, every reading the build plays is copied
# first, or the release stops (readings-mirror-r2).
npm run -s media:mirror-readings -- --if-on
start=$(date +%s)
npm run build --silent
# Keep it fast: no page kind much slower than its baseline (speed plan step 8).
BUILD_SECONDS=$(($(date +%s) - start)) npm run -s check:speed
# Accessibility, security and privacy on every page kind, light and dark.
npm run -s check:pages
# No sideways scroll on a 390px phone (design rules; contrast is in check:pages).
npm run -s check:design-pages
# Every check passed: replaced art and audio go up now, and are purged.
npm run -s media:sync
echo "$sha" > "$(git rev-parse --git-dir)/myrtle-built"
echo "build passed for $(git log -1 --format='%h %s' "$sha")"
