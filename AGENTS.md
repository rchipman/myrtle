<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Design rules

Read docs/design-system/RULES.md before any UI work: every design call Rob has made, one line each, with why and how it is held. When Rob gives a design verdict, add or change its rule there in the same commit. Then read docs/design-system/PATTERNS.md: each job and the component that already does it. Reuse it; a new pattern is Rob's call, and a new component needs its line there or check:design fails.

## Working here

- Commit and push to `dev`. `main` is live: only after `npm run build:main`
  passes locally, and only with Rob's go-ahead. Never force-push or skip hooks.
- Before each commit: prettier, `npm run -s validate` (0 errors), tsc and eslint
  for code, a line in `docs/DECISIONS.md`, and every runtime dependency in
  `THIRD_PARTY_LICENSES.md`.
- Don't edit ILLUSTRATION_GUIDE, docs/design-system, docs/brand or the art
  guides without Rob. `scripts/art/prompts.json` takes additions only.
- The plan is the studio's `products/myrtle/status.yaml` (the hub's Myrtle
  page); there is no progress page here. Where each kind of doc lives:
  `~/Dev/studio/docs/where-docs-live.md`. Finished docs go to `docs/archive/`.
- Worktrees are slim (slim-worktrees, 2026-12-19). `public/art`, `public/audio`
  and `docs/art` are about 1.3 GB of the 1.5 GB a full worktree costs. For a job
  that doesn't write art, run `node ~/Dev/studio/kit/slim-worktree.mjs <worktree>
  public/art public/audio docs/art` on the new worktree: it leaves them out of
  the checkout (157 MB, 3 s) and links them to this repo's copy, so builds,
  screenshots and `git status` work as usual. The links point at the main
  checkout: a job that generates or changes art needs a full worktree.
- New source art (references, scenes, candidates) goes to the data root, not
  git (art-out-of-git): `scripts/art/art-root.mjs` (`$MYRTLE_DATA`, default
  `~/Library/Application Support/myrtle`). Run `npm run art:manifest` after adding
  a file there; pre-commit refuses new images under docs/art.
