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

## Not done

- **Clustering** (supercluster with numbered discs) was the fallback if hiding the small pins was not enough. On the first look it isn't needed.
- **The other maps** (book pages, era front doors, place sheets) still use one pin size. Carrying the sizes over is about an hour of work.
