# Illustration Guide (draft)

Status: style direction chosen from Gemini experiments (Dec 2026). Stretch goal — v1 ships with historical art + SVG tokens; this guide defines the future portrait/token style.

## Rules in force (read first)

The painted-portrait style below is retired (2026-12-09, Rob: "take out the high fidelity hero images and medallions"). What holds now, with the look's own rules in [design-system/RULES.md](design-system/RULES.md) under Art and portraits:

- **One sketch style.** AI art is faceless, unfinished Flash sketches; no Nano Banana Pro paintings. Generate with `scripts/art/batch.mjs` (Gemini Batch, about half price); both art scripts refuse Pro models. The immediate full-price path only when Rob asks for a quick turnaround in that conversation (Rob, 2026-12-09: "lets always batch from now on unless i direct otherwise").
- **God.** Historical, openly licensed art may show God, captioned as the artist's picture. AI art shows God only as the hand (the existing sketch), light, cloud or symbols, never a face or figure (Rob, 2026-12-08). Keep the "Never depict God as a figure" lines in `scripts/art/prompts.json`. A blanket "never depicted" rule made book agents skip good Commons paintings (Tissot, Holbein, Isaiah 6), so briefs carry this rule instead.
- **Nudity** is fine in historical art, tagged `nudity: true` with a swap (docs/plans/hydrate-book.md says how); AI art never has it. No gore.
- **Reuse before generating** (Rob, 2026-12-08: "you can crop out various details for other medallions potentially for more variety"). When a batch lands, ask what else it can feed: medallions, stand-ins, cards, era front doors. Place stand-ins can be square details cropped from the busy lower third of the atlas bands (`public/art/atlas/band-*-{1,2,3}.webp`), run through the sizes in `scripts/assets/crop-portraits.ts` and varied per place, steady by place id, the way `bandOf()` in `src/lib/scene-kind.ts` picks a painting. Keep the style the same as the existing medallions.
- **Stand-in faces are Claude's call**, pins included: when `npm run art:stand-ins` moves a pin or a face looks off, fix it and mention it as a note (Rob, 2026-12-12). No shared face among named people in one book or one chapter.
- **Every AI art change updates /generated-art** in the same commit; `npm run validate` fails on a portrait no section shows.

## Reference
- Canonical style reference: `docs/art/reference/jesus-v3.jpeg (add moses-v1.jpg as a second reference)` (circular brushed-medallion portrait). Attach it to every new portrait prompt.

## The look (in our own words)
- Hand-painted illustration with simplified, slightly stylized proportions and features.
- Faces and clothing built from bold flat-to-soft painted planes, 3–4 tone steps per color; no photographic skin detail.
- Strong clean silhouette with softened edges.
- Warm saturated palette (ochre, terracotta, olive, gold) with ONE accent color per figure.
- Soft directional light from the left.
- Bust framing, centered, eyes at roughly the upper third.
- Background loosely painted, showing the figure's key place, contained in a **circular medallion with a brushed edge fading into a plain off-white canvas**. The circle crops cleanly to avatars, entity chips, map pins, and collection cards.
- Dignified and reverent, never cartoonish. Historically grounded ancient Near Eastern / Mediterranean clothing and features.
- Always: no halo, no text, no frame, no logo; square image.

## Accuracy notes
- Tassels (tzitzit) belong at the four corners of the outer garment/mantle — not along sleeves or hems.
- Moses: no horns. God the Father: never depicted as a figure in AI art (historical art may; see Rules in force). The Prophet Muhammad: never depicted.

## Base prompt (swap the subject paragraph)
```
Stylized character portrait illustration of [SUBJECT: who, era, age, features, clothing, one iconic prop, expression]. Background: [KEY PLACE and light].
Style: hand-painted illustration with simplified, slightly stylized proportions and features; faces and clothing built from bold flat-to-soft painted planes with only 3–4 tone steps per color (no photographic skin detail or pores); strong clean silhouette with softened edges; rich warm saturated palette of ochre, terracotta, olive and gold with [ACCENT COLOR] as the single accent; soft directional light from the left. Bust framing, centered, background loosely painted inside a circular medallion whose brushed edge fades into a plain off-white canvas. Dignified, reverent, not cartoonish. Historically grounded ancient Near Eastern clothing and features. No halo, no text, no frame, no logo. Square image.
Match the painting style, lighting, color palette, medallion shape and framing of the attached reference image exactly.
```

## Open decisions
- Dark mode: keep the off-white canvas as a consistent "card" in both modes, or regenerate on transparent/neutral grey.
- Accent color per figure (e.g., Jesus indigo, David deep red, Moses ochre-gold?) — keep distinct for the Atlas.

## Asset tiers (generate in this order)
1. **Canonical portrait** — one per figure; the identity token used everywhere (chips, pins, cards, collection). Every later image of that figure uses it as a reference.
2. **Life-stage variants** — only for figures whose story spans very different ages/roles and who appear on journeys/timelines: Moses (prince of Egypt → shepherd in Midian → elder at Sinai), David (shepherd boy → king), Joseph (youth in Canaan → vizier of Egypt), Jesus (infant with Mary for the nativity), Peter (fisherman → leader in Acts). Same medallion bust framing; the Atlas/journey shows the variant matching the moment.
3. **Scene vignettes** — key moments for journey stops and Path sessions (e.g., the burning bush, crossing the sea, the tablets at Sinai, David and Goliath, the Sermon on the Mount, Paul's shipwreck). Wider medallion compositions, figures smaller, attached canonical portraits as character references. Until made, historical public-domain art fills these slots.
Manifest structure: entity → canonical + variants[] + scenes[], each with prompt, references used, model, date, review status.

## Canonical portraits — status
| Figure | File | Accent | Signature detail | Status |
|---|---|---|---|---|
| Jesus | jesus-v3.jpeg | indigo | tasseled mantle, Sea of Galilee | approved (fix tassels to mantle corners in a final pass) |
| Moses | moses-v1.jpg | burnt terracotta | staff, Sinai peaks at dusk | approved |
| Abraham | abraham-v2.jpeg | saffron | gazing at the first stars (Gen 15:5), terebinths & tents at Mamre | approved (v1-draft rejected: face copied from Moses) |
| David (king, 30s) | david-king-v2.jpeg | crimson | lyre mid-song, gold circlet, small walled hilltop town | approved (v1 had an anachronistic fortress city) |
| Mary | mary-v1.jpeg | soft sky blue | contemplative half-smile, 'pondering in her heart' (Luke 2:19), Nazareth hillside | approved — strongest of the set; good secondary style reference |
| Paul | paul-v1.jpeg | slate blue-grey | pen and papyrus letter mid-sentence, Mediterranean harbor with merchant ship | approved |
| Peter | peter-v1.png | sea teal | net over shoulder, warm grin, Galilee shore | approved (API) — masts a bit tall |
| Noah | noah-v1.png | olive green | dove with olive leaf landing on raised hand, ark, rainbow | approved (API) |
| Joseph (youth) | joseph-v1.png | many-colored robe | dreamy gaze, flocks at dusk with first stars | approved (API) |
| Ruth | ruth-v1.png | barley gold | gleaned barley, gleaners, Bethlehem fields | approved (API) |
| Jerusalem (1st c.) | jerusalem-v1.png | limestone white | Herod's Temple from the Mount of Olives | approved (API) — place vignette |
| David (youth, ~16) | david-youth-v1.png | crimson | shepherd's staff, sling with stone, lamb — life-stage variant generated from the king portrait | approved (API) — same face/hair carries across ages |
| Joseph of Nazareth | joseph-nazareth-v1.png | warm umber brown | leaning on a beam in his Nazareth workshop, adze in belt | approved (API) |
| Mary Magdalene | mary-magdalene-v1.png | deep madder rose | alabaster spice jar at dawn, gazing toward first light (John 20) | approved (API) |

**Rule for every new prompt:** references are for style only — each figure must have a clearly distinct face, age, build, expression and pose from the reference images; vary props and pose so no two figures mirror each other.

## Writing briefs (for new figures)
Each brief in `scripts/art/prompts.json` = who/era/age; distinct face & build; expression; clothing with the figure's single accent color; one signature prop or gesture tied to a specific passage; pose (vary: straight-on / three-quarter / looking up / looking down); background = the figure's key place and light. Keep accents distinct from figures they appear beside.

**Sensitivity notes for specific figures**
- Adam & Eve: modest clothing of skins (Gen 3:21), never nude; Eden as garden, no serpent-with-apple cliché unless intended.
- God the Father: never depicted as a figure in AI art (the hand, light, cloud, fire, text instead). Burning bush = fire in a bush, no face.
- Mary Magdalene: a woman of means and faithful witness (Luke 8:2–3, John 20); not the later "penitent prostitute" conflation; no skull/jar tropes.
- Judas, Pharisees, priests, Jewish crowds: never caricatured (no antisemitic tropes in features, gold, or color); depict as ordinary first-century Jewish people.
- Enemies and foreign figures (Pharaoh, Goliath, Nebuchadnezzar, Pilate): historically grounded, not demonized or exoticized.
- Angels: per the text (often appear as men); avoid baby-cherub tropes; no wings unless the passage describes them (seraphim, cherubim).

## Priority queue (canonical portraits)
- **Batch 1 (in progress):** Peter, Noah, Joseph (son of Jacob), Ruth; place: Jerusalem.
- **Batch 2 — pilot books & journeys:** Sarah, Isaac, Rebekah, Jacob, Rachel, Adam & Eve, Aaron, Miriam, Naomi, Boaz, John the Baptist, Mary Magdalene, Joseph of Nazareth; places: Sea of Galilee, Bethlehem, Nazareth, Sinai, Egypt (Nile), Babylon, Rome.
- **Batch 3 — kings, prophets, women of faith:** Samuel, Saul, Solomon, Elijah, Elisha, Isaiah, Jeremiah, Daniel, Esther, Deborah, Hannah, Jonah, Nehemiah, Ezra.
- **Batch 4 — New Testament & early church:** James, John, Andrew, Thomas, Matthew, Martha & Mary of Bethany, Lazarus, Stephen, Barnabas, Lydia, Priscilla & Aquila, Timothy, Luke.
- Life-stage variants and scenes come after canonical portraits (see Asset tiers).

## Hero scenes — status (16:9, in docs/art/scenes/)
| Scene | File | Notes |
|---|---|---|
| Creation | scene-creation-v1.png | Eden at dawn, animals at peace, no figures (#2 rejected: houses in Eden) |
| Noah | scene-noah-v1.png | family, ark, animals, rainbow, dove |
| Abraham | scene-abraham-v1.png | under the stars at Mamre |
| Red Sea | scene-red-sea-v1.png | central Moses, pillar of fire, walls of water — good for center crops |
| David & Goliath | scene-david-goliath-v1.png | youth David mid-swing, armies on hillsides; Goliath's height modest — fits the "four cubits" reading |
| Exile | scene-exile-v1.png | harps on the trees, Babylon and ziggurat |
| Nativity | scene-nativity-v1.png | cave-stable, shepherds, no Magi star (#1 rejected: conflates Matthew's star with Luke's shepherds) |
| Sermon on the Mount | scene-sermon-mount-v1.png | Jesus with Peter (net) beside, crowd, Sea of Galilee |
| Empty tomb | scene-empty-tomb-v1.png | Mary Magdalene (rose) leading the women, stone rolled away, linen cloths |
| Paul's voyage | scene-paul-voyage-v1.png | Paul with letter at the bow (#2 rejected: included Peter, who wasn't on the voyage) |
Open notes: Goliath's armor is generic Bronze Age/Greek — fine for v1; a Goliath portrait (if wanted) should use 1 Sam 17:5–7 armor (bronze helmet, scale armor, greaves, javelin) and avoid a Greek hoplite crest.
