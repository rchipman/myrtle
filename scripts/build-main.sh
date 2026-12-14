#!/bin/sh
# The production build, run here before main moves (see .githooks/pre-push).
# On success it records the commit, so the hook lets main go to it.
set -e
sha=$(git rev-parse HEAD)
# /tfl/status must move with each release: mark what shipped, list what's next
# (Rob, 2026-12-13). Fails if status.yaml is unchanged
# since main.
git fetch --quiet origin main || true
if git diff --quiet origin/main "$sha" -- status.yaml; then
  echo "build:main stopped: /tfl/status is unchanged since main." >&2
  echo "In status.yaml, mark what shipped (state: done, done: date) and what is next, then commit and run this again." >&2
  exit 1
fi
# No known high or critical holes, no new copyleft or unknown licence.
npm run -s check:deps
npm run -s check:tests
start=$(date +%s)
npm run build --silent
# Keep it fast: no page kind much slower than its baseline (speed plan step 8).
BUILD_SECONDS=$(($(date +%s) - start)) npm run -s check:speed
# Accessibility, security and privacy on every page kind, light and dark.
npm run -s check:pages
echo "$sha" > "$(git rev-parse --git-dir)/myrtle-built"
echo "build passed for $(git log -1 --format='%h %s' "$sha")"
