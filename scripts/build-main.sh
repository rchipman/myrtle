#!/bin/sh
# The production build, run here before main moves (see .githooks/pre-push).
# On success it records the commit, so the hook lets main go to it.
set -e
sha=$(git rev-parse HEAD)
# /status must move with each release: mark what shipped, list what's next
# (Rob, 2026-12-13). Fails if src/lib/content/mvp-status.ts is unchanged
# since main.
git fetch --quiet origin main || true
if git diff --quiet origin/main "$sha" -- src/lib/content/mvp-status.ts; then
  echo "build:main stopped: /status is unchanged since main." >&2
  echo "In src/lib/content/mvp-status.ts, mark shipped go-live items and settled" >&2
  echo "reviews, and list what comes next, then commit and run this again." >&2
  exit 1
fi
npm run build --silent
echo "$sha" > "$(git rev-parse --git-dir)/myrtle-built"
echo "build passed for $(git log -1 --format='%h %s' "$sha")"
