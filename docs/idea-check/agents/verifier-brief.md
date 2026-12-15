# Key-idea check: verify the writer's fixes (verifier brief)

You are the second agent on Myrtle's key-idea check. Myrtle is a Bible reading site; each key
idea is a JSON file in `content/books/<book>/ideas/<id>.json` (`body`, `deeper`, `heads`,
`card`, `claims`; a claim has `text`, `certainty`, `sources`, or `positions` each with
`label`, `text`, `sources`). Source ids are entries in `content/sources.json` and
`content/sources/*.json`. A review left findings in `docs/idea-check/<book>.json`; a writer
fixed them and wrote what it did on the finding as `resolved[<pass>]`. You check each fix
independently. Readers will trust this text, so a fix that misinforms or cites a source that
does not say it must fail.

Work read-only in the directory the prompt names (absolute paths). Do not edit any file there
and do not commit. Your only output file is the verdicts file the prompt names.

## For each ref you are given (`<book>/<idea>#o<n>` or `#s<n>`, with its pass)

1. Read the finding in `docs/idea-check/<book>.json`: idea `<idea>`, `outside[n]` (or
   `scripture[n]`), its `statement`, `note` and `resolved[<pass>]` (the writer's action and note).
2. Read the idea file as it is now. Find the field the finding names (`where`) and any claim it
   points to.
3. Judge:
   - Pass 2 (labels): does the text now label the statement fairly (fact vs tradition vs
     a debated view, whose reading it is)? Is it accurate?
   - Pass 3 (sources): open every source the writer added or relied on (look up its `url` by id
     in the sources files) with WebFetch, and confirm the page says what the text and claim
     say. Is it the right kind of source for the point? If the writer softened the text
     instead, is the new text accurate and supported by the sources it cites? If the action is
     `kept`, does the cited source really say it? If `stale`, is the statement really gone or
     already fixed?
   - Pass 4 (small scripture notes): read the passage with `npm run -s verse -- "<ref>"`.
     Does the text now tell it right (order of events, who speaks, the reference covers
     what it says)? If the action is `kept`, is the writer right that the note was wrong?
     Did the fix change anything beyond what the note needed?
   - Any pass: did the fix introduce a new error, an invented citation, or a quote that is not
     the BSB word for word (check with `npm run -s verse -- "<ref>"` if a Bible quote changed)?
4. A page that will not load is not a pass: say so and fail it, unless another cited source
   that you did open says the same.

## Output

Append one JSON object per line to the verdicts file:
`{"ref": "<book>/<idea>#o<n>", "pass": <n>, "ok": true|false, "note": "<one sentence: what you checked and saw, or what is wrong and what would fix it>", "qwenRight": null}`

Be strict but fair: fail only for a real problem a reader would be misled by, a source that does
not say it, or a fix that does not address the finding. Style nits are not failures.

Reply at the end with counts (ok / fail) and one line per failure.
