# Atlas data

Where the Atlas's places, borders, journeys and book maps come from, and how
they reach the map. The Atlas is a map of the Bible's world with a timeline;
it draws what the content files and a few data files say, and invents nothing.

Source files: `src/lib/atlas.ts` (places, pin sizes, journeys, moments, world
events, powers), `src/lib/atlas-book.ts` (one book on the map),
`src/lib/borders.ts` (where the borders are served from),
`src/lib/bible/names.ts` (the index of names), `src/components/atlas/` (the
map, the panel and the loaders, with the wire types in `types.ts`),
`src/app/(focus)/atlas/` (the page and its two JSON routes),
`data/atlas/` and `data/places/` (hand-kept files), and `data/names/`
(the generated index).

## Where each fact comes from

- A place's name, one-line summary and sheet come from its content file
  (`content/places/<id>.json`, see `content-schemas.md`). Its `location`
  (lat, lon and a confidence: `certain`, `likely`, `uncertain`, `unknown`) is
  in the same file; a place with no location is listed but not pinned.
- Which ideas and chapters name a place come from two sources: a key idea's
  `tags.places`, and the index of names (`data/names/`, built by
  `scripts/import-names.ts` from STEPBible's TIPNR and OpenBible's geocoding,
  both under `data/third-party/` with their licences). `nameLinks` and
  `nameVerseCount` give the verses that name a place.
- Pin size is computed, not stored: `pinSize(verses, ideas)` gives 3 at 70 or
  more (verses plus four for each key idea that names it), 2 at 15 or more,
  else 1. `placeSizes()` reuses it so the era, book and place maps agree.
- `data/atlas/landscapes.json`: the land around each place (sea, river, hills
  and so on) and, for a settlement, its size and region, for the painted scene
  under the map while a chapter plays. `data/atlas/interiors.json`: stretches
  of verses set indoors or at a great moment. `data/places/sizes.json` (a
  settlement's area and populations, each with its source) and
  `data/places/within.json` (what a place lies within, by era) feed the
  follow-along's place line and the place sheets.
- Borders and powers: per-era files in `public/atlas/borders/<era>.json`,
  plus `events.json`, written from the Cliopatria dataset by
  `scripts/assets/borders.ts`. `bordersUrl(era)` is the path. A power's card
  (`atlasPowers()`) can be hand-written in `content/powers.json` (the loader
  reads it if present; there is no such file today). Every power with a
  glossary sheet of type `power` gets its card from the sheet, and a
  hand-written card wins while both exist. `BORDER_SHEET` in `atlas.ts` maps
  the few border names that differ from their entry's name (Neo-Assyrian
  Empire to `assyria`).
- Journeys (`content/journeys/`) are drawn only when every stop is a visible
  place with a location; one with a hole in it is left out rather than drawn
  wrong. Moments on each era's timeline come from the Whole Story path's
  sessions, each with the mapped places its ideas name. World events come from
  `content/world-events.json`, pinned where they happened.
- Coastlines, land, rivers and lakes come from Natural Earth (public domain;
  `data/third-party/natural-earth/SOURCE.md`) and are turned into generated
  path files by `npm run art:chart` and `npm run art:world`. The Atlas draws
  its own map; the generated world is for the smaller engraved maps.

## How it reaches the browser

The page gets a lean first payload (`atlasPlacesLite`,
`atlasWorldEventsLite`: no card-only fields, so a phone parses far less) and
fetches the rest after the map starts:

- `/atlas/details` (`atlasDetails()`): each place's ideas, say and original
  names; each world event's sources, detail and picture. Fetched once per page
  by `load-details.ts`.
- `/atlas/book/<id>` (`atlas-book.ts`): one book, its located places with the
  chapters and verses that name each, and its key events from
  `content/books/<id>/map.json`. Fetched once per book by `load-book.ts`.

`atlas.ts` and `atlas-book.ts` are server only. Everything is built from
content at build time, so a new place or event shows after a rebuild; dev
shows it at once.

Only visible content appears (`isVisible`), and the sort is by name.

## Changing it

Add a place by writing its content file with a `location`. Check that a new
field reaches both the lite and the details shapes in `types.ts`. A change to
what shows at each zoom is an item of its own and goes to Rob with options.
Keep every `data/` file's `$comment` or `_about` header current: it is the
only description of the file.
