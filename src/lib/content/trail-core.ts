/** Where the story stands, for chapters that set no stop of their own. */

export type Spot = { lat: number; lon: number };

/** Farther than this from the stop, a place is somewhere else. */
export const NEAR_KM = 50;

export function kmBetween(a: Spot, b: Spot) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/**
 * Whether a chapter with no stop of its own still stands at the last stop
 * (John 13-20 in Jerusalem). It does unless the chapter tells of somewhere
 * far from there and not of the stop itself (John 21 at the Sea of
 * Tiberias). `named` is every place the chapter names; `told` is those
 * named outside speech, since "He is going ahead of you into Galilee"
 * (Mark 16:7) does not move the story.
 */
export function staysAt(
  stop: string,
  named: ReadonlySet<string>,
  told: ReadonlySet<string>,
  locate: (id: string) => Spot | undefined,
) {
  if (named.has(stop)) return true;
  const at = locate(stop);
  if (!at) return true;
  return ![...told].some((id) => {
    const there = locate(id);
    return !!there && kmBetween(at, there) > NEAR_KM;
  });
}
