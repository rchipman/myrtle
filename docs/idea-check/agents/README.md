# Agents for the key-idea check

How the builder runs passes 3 and 4 (idea-check-apply). Run every command from a worktree of the repo.

- `chunks.json`: pass 3 split into 14 chunks of books.
- `chunks-pass4.json`: pass 4 (the 268 small scripture notes) split into 4 chunks of every book, about 65 notes each.
- `writer-brief-pass4.md`: the pass 4 brief for an Opus writer. Same loop as pass 3; verification follows the item (Qwen on every changed idea, Sonnet on a 1-in-10 sample; more than 1 disagreement in 10 sends the chunk to Sonnet in full).
- `writer-brief.md`: the pass 3 brief for an Opus writer. One writer per chunk, in its own worktree, at most 2 at a time. Each writer makes one commit.
- `verifier-brief.md`: the brief for a fresh Sonnet verifier. It works read-only in the writer's worktree and writes verdicts as JSON lines.
- `apply-verdicts.mjs <verdicts.jsonl> <qwen-no.txt>`: records each verdict with `idea-check verify`, and logs Qwen's misses for the scorecard.
- `mark-all.mjs <marks.json> <pass> [action]`: marks many findings at once from a `{ref: note}` file.

A failed verdict leaves the finding open. Fix it, mark it again, and verify it again.
