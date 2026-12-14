# status.yaml

Myrtle's one list of work, read by the studio hub
(`~/Projects/tfl/studio/hub`, always up at http://studio.localhost:4400) and
checked on every commit by `npm run check:status` (the TFL kit's rules in
`scripts/tfl-kit/status-lib.mjs`, plus Myrtle's mocks-and-ideas rule). Claude
keeps it; Rob reads the hub. Agents may log a note or an answer through the
hub too: `POST http://studio.localhost:4400/action` with JSON
`{"kind":"note","product":"myrtle","text":"…","page":"…"}`. `build:main` refuses a release unless this file changed since main.

## Shape

```yaml
project: Myrtle
milestones:   # in order; the first not done is the current one
  - id: release-2
    name: Release 2
    start: 2026-12-13     # when work began
    target: 2026-12-23    # when it should land
    planned: 2026-12-20   # optional: the first target, kept if it slips
    done: 2026-12-23      # set when it lands
    goal: What "done" means for this milestone.
streams: [{ id: speed, name: Speed }, ...]
items:
  - id: kebab-id
    title: One line
    state: todo | doing | review | blocked | done
    stream: speed
    milestone: release-2  # leave out for an untriaged inbox item
    size: s | m | l       # points 1, 2, 3
    owner: claude | rob | both   # both: work we do together, in a session
    waitingOn: rob        # with ask: what exactly Rob must decide
    ask: ...
    why: ...              # required when blocked
    done: 2026-12-13      # required exactly when state is done
    ref: /tfl/mocks/x     # a route, URL or repo path
    asked: 2026-12-13     # asks logged as they came in
    quote: Rob's words, close to as said
    detail: ...
```

## Rules

- **Every ask is logged at once.** When Rob asks for something mid-session,
  add an item with `asked` and `quote` before carrying on. With no
  `milestone` it shows as the Inbox on the Now tab until placed.
- **File order is priority.** Within a milestone, items higher in the file
  come first.
- **"Continue toward <milestone>"** means: take the first open item in that
  milestone's backlog (`backlog()` in the hub's `plan.mjs`: work in
  progress first, then todo items not waiting on Rob, in file order), do it,
  mark it done, take the next. When the backlog is thin, break the goal into
  more items first (see `mvp-breakdown`).
- **Mocks and ideas.** Every folder in `src/app/tfl/mocks` and
  `src/app/tfl/ideas` needs an open item whose `ref` is its route, usually a
  `review` item waiting on Rob. Once approved: move its pieces into
  `/tfl/design-system`, delete the folder, mark the item done. The check
  fails while a closed item still has a folder.
- **Ship = done.** Each shipped item gets `state: done` and `done: date`;
  milestones get `done` when they land.
