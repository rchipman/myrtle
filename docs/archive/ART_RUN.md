# Portrait generation run — handoff for Claude Code

## Goal
Finish the canonical portrait set for Myrtle using the Gemini API, reviewing every image for style consistency and historical/biblical accuracy before it is kept.

## Context to read first
- `docs/ILLUSTRATION_GUIDE.md` — the look, accuracy notes, asset tiers, and the status table of approved portraits.
- `docs/art/reference/` — approved portraits (Jesus, Moses, Abraham, David, Mary, Paul). These define the style.
- `scripts/art/prompts.json` + `scripts/art/generate.mjs` — prompts and the generator.
- `docs/GOAL_PROMPT.md` sections "UI & Design", "Stretch Goal: Stylized Art Direction", "Evidence, Certainty & Sources" for tone and sensitivity rules.

## How to run
`node --env-file=.env scripts/art/generate.mjs <figure> [count] [model]` → candidates in `docs/art/candidates/` (gitignored). Default model gemini-3-pro-image-preview (~$0.134/image). Remaining figures: peter, noah, joseph, ruth, jerusalem.
Budget: stay under $10 for this run without asking me; prepaid balance $20, monthly cap $100. Never print or commit the key.

## Review checklist (view every candidate image)
1. **Style match** with the references: flat-to-soft painted planes, warm palette, single accent color, light from the left, round brushed medallion on off-white, figure contained in the circle, not photoreal, not cartoonish.
2. **Distinct identity**: face, age, build, expression, pose clearly different from every approved portrait (reject anything that copies a reference face — this happened with Abraham v1).
3. **Accuracy**: era-appropriate clothing/architecture (e.g., no medieval towers for Iron Age Jerusalem; first-century Herodian Temple for Jerusalem), correct props (Noah: dove with olive leaf; Ruth: barley; Joseph: many-colored robe; Peter: fishing net), tassels only at garment corners, no anachronisms.
4. **Respect rules**: no halos, crowns on Mary, keys for Peter, swords for Paul, horns for Moses; never depict God the Father as a figure; dignified, no gore.
5. **Artifacts**: hands/fingers, garbled text, extra limbs, warped faces.

## Iterate
- If a candidate fails, adjust that figure's prompt in `prompts.json` (add a specific correction) and regenerate (max ~4 attempts per figure before asking me).
- Copy each approved image to `docs/art/reference/<figure>-v1.<ext>` and add a row to the status table in `docs/ILLUSTRATION_GUIDE.md` (file, accent, signature detail, notes).
- Show me the keepers (paths) and a one-line verdict per figure at the end, plus total images generated and estimated spend. Log rejected attempts and why in `docs/art/ART_LOG.md`.
