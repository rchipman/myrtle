# Atlas pins

Rob, 2026-12-13: the Atlas is crowded when zoomed out, and every place looks equally important. Pins should be sized by importance, and the small ones should step back until the reader zooms in.

## Built

- **Score.** Each place's score is the number of verses that name it (from the names index, `nameVerseCount` in src/lib/bible/names.ts) plus 4 for each key idea it appears in. Without the ideas term, a place such as Golgotha, named in only a few verses but central to the story, would sit with the smallest pins.
- **Three sizes** (`pinSize` in src/lib/atlas.ts, `PIN_STEPS`):
  - large: score 70 or more. 46 of the 276 placed pins, such as Jerusalem, Egypt, Babylon and Bethlehem.
  - medium: score 15 or more. 80 pins.
  - small: everything else. 150 pins.
- **Dot sizes:** 20, 16 and 12 px (`DOT` in atlas-map.tsx). The medallion and the label sit centred on whichever dot is used.
- **Small pins step back below zoom 6** (`SMALL_PINS_FROM`). Their dots fade out, and their labels give up their place to the bigger pins. A small pin stays visible below zoom 6 when it is:
  - the focused place;
  - a journey stop or the current step;
  - named in the open moment;
  - in the scene's places.
- Labels are placed in order of size first, then by how many eras a place appears in, so the big names win any collision.

- **The other maps** (2026-12-14, Rob: "lets do pins next"). A place keeps its Atlas size everywhere (`placeSizes` in src/lib/atlas.ts):
  - era front doors and a book page's era map: dots 7, 5 and 3.5 px across the radius; names shown for every medium and large place, and for any place the era names more than once; big names win a collision. The stills in public/maps/eras and books were made again.
  - a book's chapter-by-chapter map (the reader's context panel and the Atlas's book mode): this chapter's places 6, 5 and 4 (2 more when focused), earlier ones 3.5, 3 and 2.5. A place we haven't written up is sized by its verses alone.
  - a place sheet's map: the place itself as before; its neighbours 5.5, 4.5 and 3.5.
  - a walked trail keeps one size for its stops: they are a route, not a ranking.

## Not done

- **Clustering** (supercluster with numbered discs) was the fallback if hiding the small pins was not enough. On the first look it isn't needed.
