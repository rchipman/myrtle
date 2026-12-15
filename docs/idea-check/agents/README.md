# Agents for the key-idea check

How the builder runs passes 3 and 4 (idea-check-apply). Run every command from a worktree of the repo.

- `chunks.json`: pass 3 split into 14 chunks of books. 1 (Genesis to Numbers) and 2 (Deuteronomy to Judges) are done.
- `writer-brief.md`: the brief for an Opus writer. One writer per chunk, in its own worktree, at most 2 at a time. Each writer makes one commit.
- `verifier-brief.md`: the brief for a fresh Sonnet verifier. It works read-only in the writer's worktree and writes verdicts as JSON lines.
- `apply-verdicts.mjs <verdicts.jsonl> <qwen-no.txt>`: records each verdict with `idea-check verify`, and logs Qwen's misses for the scorecard.
- `mark-all.mjs <marks.json> <pass> [action]`: marks many findings at once from a `{ref: note}` file.

A failed verdict leaves the finding open. Fix it, mark it again, and verify it again.
