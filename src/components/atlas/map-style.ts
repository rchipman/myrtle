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
  };
  probe.remove();
  return c;
}

export function mapStyle(): StyleSpecification {
  const c = themeColors();
  return {
    version: 8,
    sources: { omt: { type: "vector", url: TILES } },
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
    ],
  };
}

/** Restyles a map when the reader switches theme; returns the observer. */
export function watchTheme(m: MlMap) {
  const o = new MutationObserver(() => m.setStyle(mapStyle()));
  o.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "data-contrast"],
  });
  return o;
}
