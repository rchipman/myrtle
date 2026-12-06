/**
 * The Atlas's map style, shared by the full map and the small locator maps in
 * Path sessions: OpenFreeMap's free, keyless vector tiles (OpenStreetMap
 * data) drawn in the theme's own tokens, so the map is monochrome in Paper and
 * Ink. Client only: it reads the tokens from the page.
 */
import type { Map as MlMap, StyleSpecification } from "maplibre-gl";

export const TILES = "https://tiles.openfreemap.org/planet";
export const CREDIT =
  'Places: <a href="https://www.openbible.info/geo/">OpenBible.info</a> (CC BY)';

/** Reads the theme's colors as rgb() strings MapLibre understands. */
function themeColors() {
  const probe = document.createElement("span");
  document.body.append(probe);
  const read = (token: string) => {
    probe.style.color = `var(${token})`;
    return getComputedStyle(probe).color;
  };
  const c = {
    land: read("--page"),
    water: read("--surface-sunken"),
    line: read("--rule"),
    strong: read("--rule-strong"),
    ink: read("--ink"),
  };
  probe.remove();
  return c;
}

/** No journey drawn. */
export const NO_ROUTE: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [],
};

/**
 * The style, with an optional journey route drawn over the land (the pins are
 * HTML and sit above it).
 */
export function mapStyle(
  route: GeoJSON.FeatureCollection = NO_ROUTE,
): StyleSpecification {
  const c = themeColors();
  return {
    version: 8,
    sources: {
      omt: { type: "vector", url: TILES },
      route: { type: "geojson", data: route },
    },
    layers: [
      { id: "land", type: "background", paint: { "background-color": c.land } },
      {
        id: "water",
        type: "fill",
        source: "omt",
        "source-layer": "water",
        paint: { "fill-color": c.water },
      },
      {
        id: "coast",
        type: "line",
        source: "omt",
        "source-layer": "water",
        paint: { "line-color": c.line, "line-width": 0.6, "line-opacity": 0.6 },
      },
      {
        id: "rivers",
        type: "line",
        source: "omt",
        "source-layer": "waterway",
        filter: ["==", ["get", "class"], "river"],
        paint: {
          "line-color": c.line,
          "line-width": ["interpolate", ["linear"], ["zoom"], 5, 0.5, 10, 1.4],
        },
      },
      {
        id: "borders",
        type: "line",
        source: "omt",
        "source-layer": "boundary",
        filter: [
          "all",
          ["==", ["get", "admin_level"], 2],
          ["!=", ["get", "maritime"], 1],
        ],
        paint: {
          "line-color": c.strong,
          "line-width": 0.6,
          "line-opacity": 0.35,
          "line-dasharray": [3, 2],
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
) {
  const o = new MutationObserver(() => m.setStyle(mapStyle(route())));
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
