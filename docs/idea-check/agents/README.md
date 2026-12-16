# Agents for the key-idea check

How the builder runs passes 3 and 4 (idea-check-apply). Run every command from a worktree of the repo.

- `chunks.json`: pass 3 split into 14 chunks of books.
- `chunks-pass4.json`: pass 4 (the 268 small scripture notes) split into 4 chunks of every book, about 65 notes each.
- `writer-brief-pass4.md`: the pass 4 brief for an Opus writer. Same loop as pass 3. The item planned Qwen on every changed idea with Sonnet on a 1-in-10 sample, more than 1 disagreement in 10 sending the chunk to Sonnet in full. Qwen has been wrong on every NO it gave (0 of 26 in passes 1-2, then 5, 6 and 13 of 13 overturned), so each pass 4 chunk goes to Sonnet in full; Qwen still runs in `mech` for the scorecard.
- `writer-brief.md`: the pass 3 brief for an Opus writer. One writer per chunk, in its own worktree, at most 2 at a time. Each writer makes one commit.
- `verifier-brief.md`: the brief for a fresh Sonnet verifier. It works read-only in the writer's worktree and writes verdicts as JSON lines.
- `apply-verdicts.mjs <verdicts.jsonl> <qwen-no.txt>`: records each verdict with `idea-check verify`, and logs Qwen's misses for the scorecard.
- `mark-all.mjs <marks.json> <pass> [action]`: marks many findings at once from a `{ref: note}` file.

A failed verdict leaves the finding open. Fix it, mark it again, and verify it again.
