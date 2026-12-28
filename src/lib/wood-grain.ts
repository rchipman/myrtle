/**
 * Woodgrain for a drawn plank (dive-folio-look, Rob, 2026-12-28: "can the
 * wood parts have a subtle woodgrain?"). Fine uneven lines along the plank's
 * length, bending round a knot where it has one. Seeded, so a plank is the
 * same on every load, on the server and in the browser.
 */
export type Plank = {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Which way the plank runs, and so its grain. */
  along: "x" | "y";
  seed: number;
  /** How far along it a knot sits, 0 to 1; none without. */
  knot?: number;
};

export type Grain = {
  /** The dark lines and the light ones between them, as single paths. */
  dark: string;
  light: string;
  /** The knot's rings, or "" for a plank without one. */
  knot: string;
};

const GAP = 2.4;
/** Kept clear at each long edge, so a line never touches the plank's side. */
const EDGE = 1.6;
const STEP = 12;

/** mulberry32: small, seeded, the same everywhere. */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export function woodGrain(plank: Plank): Grain {
  const rand = random(plank.seed);
  const flat = plank.along === "x";
  const [length, depth] = flat ? [plank.w, plank.h] : [plank.h, plank.w];
  // u runs along the plank, v across it
  const at = (u: number, v: number) =>
    flat
      ? `${r1(plank.x + u)} ${r1(plank.y + v)}`
      : `${r1(plank.x + v)} ${r1(plank.y + u)}`;
  const inside = (v: number) => Math.min(depth - EDGE, Math.max(EDGE, v));

  const eye =
    plank.knot === undefined
      ? undefined
      : { u: plank.knot * length, v: depth * 0.42, r: depth * 0.13 };

  const wave = { phase: rand() * 6.3, turns: 1.5 + rand() };
  const lines = { dark: "", light: "" };
  let n = 0;
  for (let v0 = EDGE; v0 < depth - EDGE; v0 += GAP * (0.55 + rand() * 0.9)) {
    const drift = rand() * 0.5;
    const v = (u: number) => {
      let y =
        v0 +
        0.8 *
          Math.sin(
            (u / length) * 6.3 * wave.turns + wave.phase + drift + v0 * 0.05,
          );
      if (eye) {
        // the lines part round the knot and close again past it
        const [du, dv] = [(u - eye.u) / (eye.r * 3.2), y - eye.v];
        const push =
          eye.r * 1.7 * Math.exp(-du * du) * Math.exp(-Math.abs(dv) / 7);
        y += dv < 0 ? -push : push;
      }
      return inside(y);
    };
    // a line starts and stops where it likes, as real grain does
    let u = rand() < 0.5 ? 0 : rand() * length * 0.3;
    while (u < length - STEP) {
      const end = Math.min(length, u + length * (0.35 + rand() * 0.6));
      let d = `M${at(u, v(u))}`;
      for (let k = u + STEP; k < end; k += STEP) d += `L${at(k, v(k))}`;
      d += `L${at(end, v(end))}`;
      lines[n % 3 === 2 ? "light" : "dark"] += d;
      u = end + 6 + rand() * length * 0.12;
    }
    n++;
  }

  let knot = "";
  if (eye)
    for (const k of [1, 0.45]) {
      const [a, b] = [eye.r * 1.7 * k, eye.r * k];
      const [ru, rv] = flat ? [a, b] : [b, a];
      knot += `M${at(eye.u - a, eye.v)}A${r1(ru)} ${r1(rv)} 0 1 1 ${at(eye.u + a, eye.v)}A${r1(ru)} ${r1(rv)} 0 1 1 ${at(eye.u - a, eye.v)}Z`;
    }
  return { ...lines, knot };
}
