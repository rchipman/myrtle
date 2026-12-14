/**
 * A book followed chapter by chapter, drawn on a MapLibre map: the places the
 * chapter names as dots with their names, the places named before it as faint
 * dots, and the book's key events as rings, the chapter's own ones named. The
 * same layers serve the Atlas's "Follow a book" and the reader's mini-map.
 */
import type {
  ExpressionSpecification,
  LngLatBoundsLike,
  Map as MlMap,
} from "maplibre-gl";
import type { AtlasBook } from "./types";
import { themeColors } from "./map-style";

const LAYERS = [
  "book-past",
  "book-now",
  "book-events",
  "book-now-label",
  "book-events-label",
] as const;

function geo(book: AtlasBook) {
  return {
    places: {
      type: "FeatureCollection" as const,
      features: book.places.map((p) => {
        const chs = Object.keys(p.verses).map(Number);
        return {
          type: "Feature" as const,
          id: p.id,
          properties: {
            id: p.id,
            name: p.name,
            // ",1,4," so a filter can ask "named in chapter 4?"
            ch: `,${chs.join(",")},`,
            size: p.size,
            first: Math.min(...chs),
          },
          geometry: { type: "Point" as const, coordinates: [p.lon, p.lat] },
        };
      }),
    },
    events: {
      type: "FeatureCollection" as const,
      features: book.events.map((e) => ({
        type: "Feature" as const,
        id: e.id,
        properties: { id: e.id, title: e.title, chapter: e.chapter },
        geometry: { type: "Point" as const, coordinates: [e.lon, e.lat] },
      })),
    },
  };
}

const named = (ch: number): ExpressionSpecification => [
  "in",
  `,${ch},`,
  ["get", "ch"],
];

/**
 * Adds the book's sources and layers (call again after the style is replaced,
 * on "style.load"), showing `chapter`.
 */
export function addBookLayers(m: MlMap, book: AtlasBook, chapter: number) {
  removeBookLayers(m);
  const c = themeColors();
  const page = c.land;
  const g = geo(book);
  m.addSource("book-places", { type: "geojson", data: g.places });
  m.addSource("book-events", { type: "geojson", data: g.events });
  m.addLayer({
    id: "book-past",
    type: "circle",
    source: "book-places",
    paint: {
      "circle-radius": ["match", ["get", "size"], 3, 3.5, 2, 3, 2.5],
      "circle-color": c.faint(0.45),
      "circle-stroke-width": 1,
      "circle-stroke-color": page,
    },
  });
  m.addLayer({
    id: "book-now",
    type: "circle",
    source: "book-places",
    paint: {
      // the Atlas's three sizes, a step larger when focused
      "circle-radius": [
        "+",
        ["match", ["get", "size"], 3, 6, 2, 5, 4],
        ["case", ["boolean", ["feature-state", "focus"], false], 2, 0],
      ],
      "circle-color": c.ink,
      "circle-stroke-width": 2,
      "circle-stroke-color": page,
    },
  });
  m.addLayer({
    id: "book-events",
    type: "circle",
    source: "book-events",
    paint: {
      "circle-radius": [
        "case",
        ["boolean", ["feature-state", "focus"], false],
        13,
        10,
      ],
      "circle-color": "rgba(0,0,0,0)",
      "circle-stroke-width": 2,
      "circle-stroke-color": c.ink,
    },
  });
  const label = {
    "text-font": ["Noto Sans Regular"],
    "text-size": 12,
    "text-anchor": "left" as const,
    "text-offset": [0.9, 0] as [number, number],
    "text-optional": true,
  };
  m.addLayer({
    id: "book-now-label",
    type: "symbol",
    source: "book-places",
    layout: {
      ...label,
      "text-field": ["get", "name"],
      // the big names win a collision
      "symbol-sort-key": ["-", 0, ["get", "size"]],
    },
    paint: {
      "text-color": c.ink,
      "text-halo-color": page,
      "text-halo-width": 1.5,
    },
  });
  m.addLayer({
    id: "book-events-label",
    type: "symbol",
    source: "book-events",
    layout: {
      ...label,
      "text-font": ["Noto Sans Italic"],
      "text-anchor": "top",
      "text-offset": [0, 1.2],
      "text-field": ["get", "title"],
      "text-max-width": 10,
    },
    paint: {
      "text-color": c.ink,
      "text-halo-color": page,
      "text-halo-width": 1.5,
    },
  });
  showChapter(m, chapter);
}

/** Takes the book off the map. */
export function removeBookLayers(m: MlMap) {
  if (!m.style) return;
  for (const id of LAYERS) if (m.getLayer(id)) m.removeLayer(id);
  for (const id of ["book-places", "book-events"])
    if (m.getSource(id)) m.removeSource(id);
}

/** Shows one chapter: its places and events bright, what came before faint.
 * Places in `hidden` are left off: drawn instead as medallions over the map
 * while the reading names them (chapter-map.tsx). */
export function showChapter(m: MlMap, chapter: number, hidden: string[] = []) {
  const now: ExpressionSpecification = hidden.length
    ? ["all", named(chapter), ["!", ["in", ["get", "id"], ["literal", hidden]]]]
    : named(chapter);
  if (!m.getLayer("book-now")) return;
  m.setFilter("book-past", [
    "all",
    ["<", ["get", "first"], chapter],
    ["!", named(chapter)],
  ]);
  m.setFilter("book-now", now);
  m.setFilter("book-now-label", now);
  m.setFilter("book-events", ["<=", ["get", "chapter"], chapter]);
  m.setPaintProperty("book-events", "circle-stroke-opacity", [
    "case",
    ["==", ["get", "chapter"], chapter],
    1,
    0.35,
  ]);
  m.setFilter("book-events-label", ["==", ["get", "chapter"], chapter]);
}

/** Marks one place or event (index id or event id), or none. */
export function focusOn(m: MlMap, book: AtlasBook, id: string | null) {
  if (!m.getSource("book-places")) return;
  for (const p of book.places)
    m.setFeatureState({ source: "book-places", id: p.id }, { focus: false });
  for (const e of book.events)
    m.setFeatureState({ source: "book-events", id: e.id }, { focus: false });
  if (!id) return;
  if (book.events.some((e) => e.id === id))
    m.setFeatureState({ source: "book-events", id }, { focus: true });
  else if (book.places.some((p) => p.id === id))
    m.setFeatureState({ source: "book-places", id }, { focus: true });
}

/**
 * Where to look for a chapter: its places and events, else everything named
 * so far, else the whole book. Null when the book names nowhere we can pin.
 */
export function chapterBounds(
  book: AtlasBook,
  chapter: number,
): LngLatBoundsLike | null {
  const pts: [number, number][] = [
    ...book.places
      .filter((p) => p.verses[chapter])
      .map((p) => [p.lon, p.lat] as [number, number]),
    ...book.events
      .filter((e) => e.chapter === chapter)
      .map((e) => [e.lon, e.lat] as [number, number]),
  ];
  const so = pts.length
    ? pts
    : book.places
        .filter((p) => Object.keys(p.verses).some((k) => Number(k) <= chapter))
        .map((p) => [p.lon, p.lat] as [number, number]);
  const all = so.length
    ? so
    : book.places.map((p) => [p.lon, p.lat] as [number, number]);
  if (!all.length) return null;
  const lons = all.map((p) => p[0]);
  const lats = all.map((p) => p[1]);
  // a single spot gets a little room around it
  const pad = all.length === 1 ? 0.6 : 0;
  return [
    [Math.min(...lons) - pad, Math.min(...lats) - pad],
    [Math.max(...lons) + pad, Math.max(...lats) + pad],
  ];
}
