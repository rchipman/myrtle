#!/bin/sh
# Push with the check run first: scripts/push.sh [git push args].
# The pre-push hook stays the guard; it skips its own run for the commit this
# script just checked, so git's connection isn't open during a long check.
# SSH keepalives are the backstop. Never skips hooks.
set -e
gd=$(git rev-parse --git-dir)
rm -f "$gd/myrtle-checked"
npm run check --silent
git rev-parse HEAD > "$gd/myrtle-checked"
export GIT_SSH_COMMAND="${GIT_SSH_COMMAND:-ssh} -o ServerAliveInterval=15 -o ServerAliveCountMax=40"
status=0
git push ${@:-origin HEAD} || status=$?
rm -f "$gd/myrtle-checked"
exit $status
