# Every floating element: portal and placement (popover-portal-edge, 2026-12-22)

Rob, 2026-12-21: "let's add a review of all tooltips and popovers to ensure
they are all portables and edge aware". His case: the stop's sound menu at 390
on his iPhone ran off the right edge. Each element below with how it renders
and how it is placed, before and after. "Top layer" is a native `popover` or
`<dialog>`: no parent's overflow, transform or stacking can clip it, as a
portal to `<body>`. The one placement is `placeBeside` in
src/components/myrtle/edge-aware.tsx. It now keeps a box inside what the
screen shows (the visual viewport, so a zoomed iPhone or one with its
keyboard up), and `useEdgeAware` caps a popover at the screen's width.

Held by e2e/popover-edges.spec.ts (`npx playwright test e2e/popover-edges.spec.ts`).
On the stop, the reader, a book page and the Atlas, it opens every native
popover with its button moved to each screen edge, and hovers the tooltip,
the chip hover cards and the Atlas pins. Each must be in the top layer or a
portal, and wholly on screen. It runs in WebKit and Chromium at 390 and
1280; all 16 pass. On the old code it fails: the journey menu at the bottom
edge reached 1189 px on a 900 px screen.

## Changed

| Element | Before | After |
| --- | --- | --- |
| Stop sound menu, "Under the stop" (bible/sound-mix.tsx) | top layer; placeBeside on the layout width | the same, now inside the visual viewport, capped at the screen's width, refit on a zoom or the keyboard |
| Every `useEdgeAware` popover: jump sheets, read-along More, notes, reading hint | top layer; placeBeside | the same, as above |
| Journey menu (shell/journey-badge.tsx) | top layer; its own place(), always below | `useEdgeAware`: flips above when there is no room below, refits on scroll |
| Shared tooltip (myrtle/tip.tsx) | portal; its own clamp | portal; `placeBeside`; at most the screen's width less 1rem |
| Chip hover card (myrtle/chip-hover-card.tsx) | portal; its own clamp | portal; `placeIn` (pure, still unit-tested) |
| Entity chip hover preview (myrtle/entity-chip.tsx) | inline `absolute bottom-full left-0 w-72`: off the right edge at 390, clipped by any overflow parent | `ChipHoverCard`, as for mentions |
| Progress cards, `Popover` and `Poppable` (progress/progress-pop.tsx) | portal; placeBeside plus its own clamp | portal; `placeBeside` with `fit: "shift"` |
| Spine facts card (myrtle/bookshelf.tsx) | portal; its own clamp | portal; `placeBeside` |
| Rolodex picker (myrtle/rolodex.tsx) | portal; its own math | portal; `placeBeside`, still hanging from its foot when it opens above |
| Atlas place and event pin cards (atlas/atlas-map.tsx) | inline in a transformed marker; flipped by a guess (260 px, 320 px), off the left edge at 390 | `Floating`: portal, `placeBeside`, follows the pin as the map pans |
| Atlas power label (atlas/atlas-map.tsx) | inline; no vertical flip, cut at the map's foot | `Floating`, 16 px off the pointer |
| Trail dot card (bible/trail-map.tsx) | inline; clamped at one side only | `Floating` |
| Card and lift celebration captions (progress/card-celebration.tsx, lift-shell.tsx) | 26rem wide, 13 px past each side at 390 | at most the screen less 1.5rem |

## Already right, unchanged

- Context sheets (chip-sheet.tsx, entity-chip.tsx, the narrator card): top layer, bottom sheets.
- Reading settings, parts list, Look it up, Sources, scene preview, picture lightbox, deck shelf, Atlas show panel: `<dialog>` modals or bottom sheets.
- Passport, celebration stages, deck spread, full-screen trail and era maps: portals, centred, scaled to fit.
- Verse menu, HardHold, listen tour, sound panel, mini player, reader side panel: fixed bars and sheets inside the screen.
- Atlas timeline moment card and the face-down card's tooltip: clamped inside their own box.

## Left as they are, with why

- Elsewhere event card (world/elsewhere-map.tsx): CSS hover inside the map box, which clips nothing; wide screens only. A many-event card has no height cap. Posted as an idea.
- First-visit welcome (path/first-visit.tsx): a fixed bottom card, not a popover. It runs off the top only on a very short landscape screen.
