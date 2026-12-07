import type { EraId } from "@/lib/story";

/**
 * The year each era's borders are drawn for on the Atlas: one moment that
 * stands for the era (its powers at their usual shape), not its whole span.
 * The outlines come from Cliopatria (Seshat, CC BY 4.0), simplified by
 * scripts/assets/borders.ts into public/atlas/borders/<era>.json.
 */
export const BORDER_YEARS: Partial<Record<EraId, number>> = {
  patriarchs: -1800,
  exodus: -1300,
  "conquest-judges": -1150,
  kingdom: -970,
  "divided-kingdom": -750,
  exile: -570,
  return: -450,
  jesus: 14,
  "early-church": 60,
};

/** Where an era's borders are served from. */
export const bordersUrl = (era: EraId) => `/atlas/borders/${era}.json`;

/** The outlines of the powers each world event names, keyed by event id. */
export const EVENT_BORDERS_URL = "/atlas/borders/events.json";

/** events.json: each outline once, and each event's powers pointing at them. */
export type EventBorders = {
  shapes: Record<string, Shape>;
  events: Record<string, { name: string; year: number; shape: string }[]>;
};

/** The credit the map carries while borders show. */
export const BORDERS_CREDIT =
  'Borders: <a href="https://github.com/Seshat-Global-History-Databank/cliopatria">Cliopatria</a>, Seshat (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), simplified';

type Ring = [number, number][];
type Shape =
  | { type: "Polygon"; coordinates: Ring[] }
  | { type: "MultiPolygon"; coordinates: Ring[][] };

/** Is the point inside the ring? (Ray casting; lon, lat.) */
function inRing([x, y]: [number, number], ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}

/** Is the point inside the polygon or multipolygon, holes left out? */
export function contains(shape: Shape, at: [number, number]): boolean {
  const polys =
    shape.type === "Polygon" ? [shape.coordinates] : shape.coordinates;
  return polys.some(
    ([outer, ...holes]) =>
      !!outer && inRing(at, outer) && !holes.some((h) => inRing(at, h)),
  );
}

export type BorderFeature = {
  type: "Feature";
  properties: {
    name: string;
    wikipedia?: string;
    /** A label point, not an outline. */
    label?: boolean;
    /** 0 to 3: neighbours differ, so their shared border reads. */
    tone?: number;
  };
  geometry: Shape | { type: "Point"; coordinates: [number, number] };
};

/** The powers whose outline holds the point: who ruled there, roughly. */
export function rulersAt(
  features: BorderFeature[],
  at: [number, number],
): string[] {
  const names = features.flatMap((f) =>
    f.geometry.type !== "Point" && contains(f.geometry, at)
      ? [f.properties.name]
      : [],
  );
  return [...new Set(names)];
}
