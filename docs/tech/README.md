# Tech docs

How this product is built, one page per area: what the code does, why it is
shaped this way, and what to watch for when changing it. The studio hub shows
these pages under the product's Tech docs tab, read fresh from this folder.

## What belongs here

- One page per area (sync, auth, the data model, the build), named for it:
  `sync.md`, `auth.md`. Short beats complete; a page someone reads beats one
  they skip.
- How the parts fit, the decisions and their reasons, the traps. Not what the
  code already says line by line, and not plans (those live in status.yaml).

## Name your source files

Each page names the files it explains, in backticks, the way you'd write
them in a review: `src/lib/sync.ts`, or a whole folder as `src/lib/sync/`.
The kit's tech-docs check holds you to it: a commit that changes a named file
without touching the page that names it is refused, unless its message has a
line saying why the page needs no change:

    docs: no change, the rename doesn't alter what the page says

This README is not checked.
