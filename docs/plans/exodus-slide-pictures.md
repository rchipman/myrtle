# Exodus and wilderness slide pictures

The pictures for `path-slide-pictures-exodus`, built 2027-01-01 on the build in
`genesis-slide-pictures.md` (mock C). No code changed: the five stops set
`cardPictures`, and the pictures are slots in `content/art/ideas.json` flagged
with `paragraph` 1 (card 2) or 2 (card 3). No art was generated.

Before, 52 of these stops' 105 slides had no picture; now only the 18 verse
slides have none. Count again with
`node scripts/art/path-slide-visuals.mjs --base http://127.0.0.1:3000 --stops slaves-and-a-fire,a-road-through-the-sea,at-sinai,forty-years-wandering,into-the-land`.

| Idea | Card | Picture | Note |
| --- | --- | --- | --- |
| a-new-king | 2 | Tissot, Pharaoh and the Midwives | |
| a-new-king | 3 | A boatman in the reeds of the Nile, photo, 2005 | |
| burning-bush | 2 | The name of God in a Torah scroll, photo | |
| burning-bush | 3 | Aaron spoke to the people, engraving | Credited to "Le Potre", probably Jean Le Pautre: said as probable |
| passover-lamb | 2 | The Four Questions, Sarajevo Haggadah | Reused |
| passover-lamb | 3 | Bouts, Ecce Agnus Dei | |
| through-the-sea | 2 | Pepijn, The Crossing of the Red Sea | Reused |
| through-the-sea | 3 | Hensel, Miriam's Song of Praise | |
| ten-words | 2 | The Nash Papyrus | Reused |
| ten-words | 3 | Caspar Luyken, the people below Sinai, engraving | |
| golden-calf | 2 | Doré, Moses Breaks the Tables of the Law | Reused |
| golden-calf | 3 | Steps and an arch on Mount Sinai, photo | Which mountain is debated |
| goodness-passes-by | 2 | A cleft between cliffs on Mount Sinai, photo | |
| goodness-passes-by | 3 | Mortier, Moses with beams of light, engraving | Probably the publisher Pieter Mortier: said as probable |
| twelve-spies | 2 | Lanfranco, Moses and the Messengers from Canaan | |
| twelve-spies | 3 | The Two Reports of the Spies, Bible card, 1907 | |
| hear-o-israel | 2 | Silver tefillin case, Germany, 1885 | |
| hear-o-israel | 3 | Tissot, The Pharisees Question Jesus | Reused |
| the-walls-of-jericho | 2 | Trench at Tell es-Sultan, photo | Reused |
| the-walls-of-jericho | 3 | Middle Bronze Age walls at Tell es-Sultan, photo | Older than Joshua |
| as-for-me-and-my-house | 2 | City wall and gate of Shechem, photo | Reused |
| as-for-me-and-my-house | 3 | Standing stone at Shechem, photo | |

The Did you know on `at-sinai` skipped its own picture, a Rembrandt already shown
at the stop. The fact now has a photo of Saint Catherine's Monastery, everywhere
it appears.

For the next set of stops:

- One picture can't sit in two ideas' slots: `validate` refuses it. Pick from
  outside `ideas.json`. Pictures from chapters, books, dives and facts are fine.
- Look at each picture at full size before writing about it. A second reader
  found mistakes in 10 of the first 22 texts, most from reading a small copy.
- Run `slide-art-narration.test.ts` before voicing. New cards change which
  picture a maker is met in first, so a maker's note may have to move, here and
  at later stops. Seven clips were voiced a second time for that.
- A photographer nothing is known about is credited in the words, with `maker`
  null in `slide-art-claims.json`.
