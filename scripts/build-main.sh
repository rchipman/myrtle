#!/bin/sh
# The production build, run here before main moves (see .githooks/pre-push).
# On success it records the commit, so the hook lets main go to it.
set -e
sha=$(git rev-parse HEAD)
npm run build --silent
echo "$sha" > "$(git rev-parse --git-dir)/myrtle-built"
echo "build passed for $(git log -1 --format='%h %s' "$sha")"
