/**
 * The Atlas's map style, shared by the full map and the small locator maps in
 * Path sessions: OpenFreeMap's free, keyless vector tiles (OpenStreetMap
 * data) and the open Terrain Tiles for relief, drawn in the theme's own
 * tokens, so the map is monochrome in Paper and Ink. Client only: it reads
 * the tokens from the page.
 */
import type {
  ExpressionSpecification,
  LineLayerSpecification,
  Map as MlMap,
  StyleSpecification,
} from "maplibre-gl";

import { BORDERS_CREDIT } from "@/lib/borders";

export const TILES = "https://tiles.openfreemap.org/planet";
export const CREDIT =
  'Places: <a href="https://www.openbible.info/geo/">OpenBible.info</a> (CC BY)';

type Rgb = [number, number, number];
const rgbOf = (css: string): Rgb => {
  const n = css.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
  return [n[0], n[1], n[2]];
};
const css = ([r, g, b]: Rgb, a = 1) =>
  `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${a})`;
/** a, moved t of the way to b. */
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/**
 * The theme's colors, and the map's own drawn from them. The sea sits a step
 * darker than the land in both themes, ruled with fine hatching like an old
 * chart, so land and water never read alike.
 */
/**
 * The washes the powers take, by tone (scripts/assets/borders.ts gives
 * neighbours different tones): ochre, sage, madder and slate, as an old
 * printed atlas tints its empires. Lighter on Ink, so they read on the dark.
 */
export const POWER_TINTS = {
  paper: ["#b8863b", "#6f8a5a", "#a0524a", "#4f6a86"],
  ink: ["#d9b26a", "#9dba86", "#d08a80", "#8eaacb"],
} as const;
/** Whether the page shows Ink (dark): its paper is darker than mid-grey. */
export function themeIsDark() {
  const probe = document.createElement("span");
  probe.style.color = "var(--page)";
  document.body.append(probe);
  const [r, g, b] = rgbOf(getComputedStyle(probe).color);
  probe.remove();
  return r + g + b < 384;
}

const tint = (dark: boolean): ExpressionSpecification => {
  const t = POWER_TINTS[dark ? "ink" : "paper"];
  return ["match", ["get", "tone"], 1, t[1], 2, t[2], 3, t[3], t[0]];
};

export function themeColors() {
  const probe = document.createElement("span");
  document.body.append(probe);
  const read = (token: string) => {
    probe.style.color = `var(${token})`;
    return rgbOf(getComputedStyle(probe).color);
  };
  const page = read("--page");
  const ink = read("--ink");
  const strong = read("--rule-strong");
  probe.remove();
  const dark = page[0] + page[1] + page[2] < 384;
  // On Ink the land is lifted to a dark grey and the sea sunk below it, so
  // the hills have room to cast shadow and the sea reads as the deep.
  const land = dark ? mix(page, ink, 0.1) : page;
  return {
    dark,
    land: css(land),
    water: css(dark ? mix(page, [0, 0, 0], 0.35) : mix(page, ink, 0.1)),
    /** How strongly the sea's ruling and coast lining are drawn. */
    rule: dark ? 0.55 : 1,
    ink: css(ink),
    inkRgb: ink,
    faint: (a: number) => css(ink, a),
    strong: css(strong),
    // hill shading: shadows fall toward black, light toward white
    shadow: dark ? "rgba(0, 0, 0, 0.6)" : css(mix(land, ink, 0.6), 0.45),
    light: dark ? css(ink, 0.14) : "rgba(255, 255, 255, 0.35)",
  };
}

/** The hatching that rules the sea, one image per theme. */
const hatchId = (dark: boolean) => (dark ? "hatch-ink" : "hatch-paper");

/**
 * Draws the sea's hatching when the style asks for it (on first load and
 * after every theme change). Call once, right after making the map.
 */
export function addPatterns(m: MlMap) {
  m.on("styleimagemissing", (e: { id: string }) => {
    if (e.id !== hatchId(true) && e.id !== hatchId(false)) return;
    if (m.hasImage(e.id)) return;
    const c = themeColors();
    const size = 6;
    const ratio = 2;
    const px = size * ratio;
    const data = new Uint8Array(px * px * 4);
    const [r, g, b] = c.inkRgb;
    // one fine horizontal rule per tile
    for (let x = 0; x < px; x++) {
      const i = (px * (px - 1) + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = c.dark ? 30 : 46;
    }
    m.addImage(e.id, { width: px, height: px, data }, { pixelRatio: ratio });
  });
}

/** English names where the map has them. */
const NAME: ExpressionSpecification = [
  "coalesce",
  ["get", "name_en"],
  ["get", "name:en"],
  ["get", "name"],
];

/** No journey drawn. */
export const NO_ROUTE: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [],
};

/**
 * The style, with an optional journey route drawn over the land (the pins are
 * HTML and sit above it). Hill shading from the open Terrain Tiles shows the
 * lie of the land: the hills of Judah, the Jordan's rift, Sinai, the Zagros.
 * No modern labels beyond the seas and rivers: the pins name the places.
 */
export function mapStyle(
  route: GeoJSON.FeatureCollection = NO_ROUTE,
  empires: GeoJSON.FeatureCollection = NO_ROUTE,
  realms: GeoJSON.FeatureCollection = NO_ROUTE,
): StyleSpecification {
  const c = themeColors();
  // an era's borders, when one is chosen, stand in for today's
  const old = empires.features.length > 0;
  // lines just off the coast, fading out to sea, as engravers drew them
  const lining = [3, 7, 12].map((offset, i): LineLayerSpecification => ({
    id: `coast-${i}`,
    type: "line",
    source: "omt",
    "source-layer": "water",
    filter: ["!=", ["get", "class"], "river"],
    maxzoom: 10,
    paint: {
      "line-color": c.ink,
      "line-width": 0.7,
      "line-offset": offset,
      "line-opacity": [0.32, 0.2, 0.1][i] * c.rule,
    },
  }));
  return {
    version: 8,
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: {
      omt: { type: "vector", url: TILES },
      relief: {
        type: "raster-dem",
        tiles: [
          "https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png",
        ],
        encoding: "terrarium",
        tileSize: 256,
        maxzoom: 12,
        attribution:
          'Relief: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Terrain Tiles</a>',
      },
      route: { type: "geojson", data: route },
      empires: {
        type: "geojson",
        data: empires,
        attribution: BORDERS_CREDIT,
        // a power is one feature per era: its name keys its hover state
        promoteId: "name",
      },
      realms: { type: "geojson", data: realms, attribution: BORDERS_CREDIT },
    },
    layers: [
      { id: "land", type: "background", paint: { "background-color": c.land } },
      {
        id: "relief",
        type: "hillshade",
        source: "relief",
        paint: {
          "hillshade-exaggeration": 0.45,
          "hillshade-shadow-color": c.shadow,
          "hillshade-highlight-color": c.light,
          "hillshade-accent-color": c.shadow,
          "hillshade-illumination-direction": 315,
        },
      },
      {
        id: "water",
        type: "fill",
        source: "omt",
        "source-layer": "water",
        paint: { "fill-color": c.water },
      },
      {
        id: "water-hatch",
        type: "fill",
        source: "omt",
        "source-layer": "water",
        paint: { "fill-pattern": hatchId(c.dark) },
      },
      ...lining,
      {
        id: "coast",
        type: "line",
        source: "omt",
        "source-layer": "water",
        paint: {
          "line-color": c.ink,
          "line-width": 0.9,
          "line-opacity": c.dark ? 0.4 : 0.55,
        },
      },
      {
        id: "rivers",
        type: "line",
        source: "omt",
        "source-layer": "waterway",
        filter: ["==", ["get", "class"], "river"],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": c.ink,
          "line-opacity": 0.5,
          "line-width": ["interpolate", ["linear"], ["zoom"], 4, 0.6, 10, 1.8],
        },
      },
      {
        // empires as tinted washes, neighbours in different tints; the
        // one pointed at deepens
        id: "empires",
        type: "fill",
        source: "empires",
        filter: ["!", ["has", "label"]],
        paint: {
          "fill-color": tint(c.dark),
          "fill-opacity": [
            "case",
            [
              "any",
              ["boolean", ["feature-state", "hover"], false],
              ["boolean", ["feature-state", "open"], false],
            ],
            c.dark ? 0.3 : 0.32,
            c.dark ? 0.14 : 0.16,
          ],
        },
      },
      {
        // dashed: the lines are drawn from scholars' estimates, not surveyed
        id: "empire-lines",
        type: "line",
        source: "empires",
        filter: ["!", ["has", "label"]],
        layout: { "line-join": "round" },
        paint: {
          "line-color": tint(c.dark),
          "line-width": 1.1,
          "line-opacity": 0.85,
          "line-dasharray": [4, 2],
        },
      },
      {
        id: "borders",
        type: "line",
        source: "omt",
        "source-layer": "boundary",
        layout: { visibility: old ? "none" : "visible" },
        filter: [
          "all",
          ["==", ["get", "admin_level"], 2],
          ["!=", ["get", "maritime"], 1],
        ],
        paint: {
          "line-color": c.strong,
          "line-width": 0.6,
          "line-opacity": 0.3,
          "line-dasharray": [3, 2],
        },
      },
      {
        // seas, gulfs and lakes, in spaced italic, as on a chart
        id: "water-names",
        type: "symbol",
        source: "omt",
        "source-layer": "water_name",
        layout: {
          "text-field": NAME,
          "text-font": ["Noto Sans Italic"],
          "text-size": [
            "interpolate",
            ["linear"],
            ["zoom"],
            3,
            ["match", ["get", "class"], ["ocean", "sea"], 12, 10],
            8,
            ["match", ["get", "class"], ["ocean", "sea"], 15, 12],
          ],
          "text-letter-spacing": 0.18,
          "text-max-width": 7,
        },
        paint: {
          "text-color": c.faint(0.6),
          "text-halo-color": c.water,
          "text-halo-width": 1,
        },
      },
      {
        id: "river-names",
        type: "symbol",
        source: "omt",
        "source-layer": "waterway",
        minzoom: 6,
        filter: ["==", ["get", "class"], "river"],
        layout: {
          "symbol-placement": "line",
          "text-field": NAME,
          "text-font": ["Noto Sans Italic"],
          "text-size": 11,
          "text-letter-spacing": 0.1,
        },
        paint: {
          "text-color": c.faint(0.55),
          "text-halo-color": c.land,
          "text-halo-width": 1.2,
        },
      },
      {
        // the powers a pointed-at world event names: stronger than an era's
        id: "realms",
        type: "fill",
        source: "realms",
        paint: { "fill-color": c.ink, "fill-opacity": c.dark ? 0.1 : 0.12 },
      },
      {
        id: "realm-lines",
        type: "line",
        source: "realms",
        layout: { "line-join": "round" },
        paint: {
          "line-color": c.ink,
          "line-width": 1.6,
          "line-opacity": 0.75,
          "line-dasharray": [3, 1.5],
        },
      },
      {
        // the empires' names, in spaced capitals as on an old wall map
        id: "empire-names",
        type: "symbol",
        source: "empires",
        filter: ["has", "label"],
        layout: {
          "text-field": ["upcase", ["get", "name"]],
          "text-font": ["Noto Sans Regular"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 3, 9, 7, 12],
          "text-letter-spacing": 0.2,
          "text-max-width": 8,
          "text-padding": 6,
        },
        paint: {
          "text-color": c.faint(0.5),
          "text-halo-color": c.land,
          "text-halo-width": 1.2,
        },
      },
      {
        // dashed: the stops are in Scripture, the roads between them are not
        id: "route",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": c.ink,
          "line-width": 2,
          // legs not yet walked, when stepping through, are faint
          "line-opacity": ["case", ["get", "ahead"], 0.2, 0.75],
          "line-dasharray": [2, 2],
        },
      },
    ],
  };
}

/** Restyles a map when the reader switches theme; returns the observer. */
export function watchTheme(
  m: MlMap,
  route: () => GeoJSON.FeatureCollection = () => NO_ROUTE,
  empires: () => GeoJSON.FeatureCollection = () => NO_ROUTE,
  realms: () => GeoJSON.FeatureCollection = () => NO_ROUTE,
) {
  const o = new MutationObserver(() =>
    m.setStyle(mapStyle(route(), empires(), realms())),
  );
  o.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "data-contrast"],
  });
  return o;
}

/**
 * A journey as lines through its stops, one per leg. Each leg bows gently to
 * the right of the way of travel, so a road out and the road back (Bethel to
 * Egypt and back) stay apart, and the line reads as a sketch rather than a
 * surveyed road. With `at` (a stop index), the legs after it are "ahead".
 */
export function routeOf(
  stops: { lat: number; lon: number }[],
  at?: number,
): GeoJSON.FeatureCollection {
  const legs = stops.slice(1).map((b, i) => {
    const coords: [number, number][] = [];
    const a = stops[i];
    const dx = b.lon - a.lon,
      dy = b.lat - a.lat;
    // control point: the midpoint, pushed sideways by a sixth of the leg
    const cx = (a.lon + b.lon) / 2 + dy / 6,
      cy = (a.lat + b.lat) / 2 - dx / 6;
    for (let k = 0; k <= 24; k++) {
      const t = k / 24,
        u = 1 - t;
      coords.push([
        u * u * a.lon + 2 * u * t * cx + t * t * b.lon,
        u * u * a.lat + 2 * u * t * cy + t * t * b.lat,
      ]);
    }
    return {
      type: "Feature" as const,
      properties: { ahead: at !== undefined && i >= at },
      geometry: { type: "LineString" as const, coordinates: coords },
    };
  });
  return { type: "FeatureCollection", features: legs };
}

/**
 * The style without hill shading, for small maps low on a page (the glossary's
 * place maps): the relief tiles are about half of what such a map downloads.
 * Full-screen maps and the Atlas keep it.
 */
export function withoutRelief(style: StyleSpecification): StyleSpecification {
  const { relief: _relief, ...sources } = style.sources;
  void _relief;
  return {
    ...style,
    sources,
    layers: style.layers.filter((l) => l.id !== "relief"),
  };
}
