/**
 * Reads the word light off a recording of an iPhone's screen
 * (iphone-recording.ts). The page says where each word sits and which one is
 * lit; the recording says what was painted. Where the two differ, Safari
 * painted it wrong: the fault Playwright's WebKit never shows, because its
 * screenshots paint the whole page afresh.
 */

/** A place on the page, in CSS pixels of the visual viewport. */
export type Box = { x: number; y: number; w: number; h: number };
export type Word = { id: number; word: string; chip: boolean; boxes: Box[] };
/** What the page says at one moment: the lit word, and ones lit before it. */
export type Sample = { t: number; lit?: Word; left: Word[] };
/** One picture from the recording, a pixel to a CSS pixel, RGB. */
export type Frame = { width: number; height: number; data: Uint8Array };
export type Fault = {
  kind: "stale" | "missing";
  word: string;
  chip: boolean;
  from: number;
  to: number;
  looks: number;
};

/** How far a colour channel moves before a word's ground counts as lit. */
const LIT = 14;
/** Room a word needs in the picture to be judged, in pixels. */
const MIN = 5;

/** The ground a box is painted on: paper is lighter than the letters on it,
 * so each channel's 90th percentile is ground, not ink (a bold "I" is more ink
 * than paper at the 75th). */
export function ground(f: Frame, b: Box): number[] | undefined {
  const x0 = Math.max(0, Math.round(b.x));
  const y0 = Math.max(0, Math.round(b.y));
  const x1 = Math.min(f.width, Math.round(b.x + b.w));
  const y1 = Math.min(f.height, Math.round(b.y + b.h));
  if (x1 - x0 < MIN || y1 - y0 < MIN) return undefined;
  const channels: number[][] = [[], [], []];
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++)
      for (let c = 0; c < 3; c++)
        channels[c].push(f.data[(y * f.width + x) * 3 + c]);
  return channels.map((v) => {
    v.sort((a, z) => a - z);
    return v[Math.floor(v.length * 0.9)];
  });
}

/** Whether a word's ground is tinted, against the strips on either side of
 * the line it sits in. Undefined when it is off the picture. */
export function isLit(f: Frame, b: Box): boolean | undefined {
  const own = ground(f, {
    x: b.x + 1,
    y: b.y + b.h * 0.2,
    w: b.w - 2,
    h: b.h * 0.6,
  });
  // the gaps between lines, just above and below the word's own box
  const around = [
    ground(f, { x: b.x, y: b.y - 9, w: b.w, h: 6 }),
    ground(f, { x: b.x, y: b.y + b.h + 3, w: b.w, h: 6 }),
  ].filter((g) => g !== undefined);
  if (!own || !around.length) return undefined;
  // lit is unlike both: one side may be a lit line, a rule or a picture
  return around.every((g) => own.some((v, c) => Math.abs(v - g[c]) > LIT));
}

const same = (a: Word | undefined, b: Word | undefined) =>
  a?.id === b?.id && JSON.stringify(a?.boxes) === JSON.stringify(b?.boxes);

/**
 * Pure: the samples a picture at `t` can be held to, or undefined while the
 * light or the page is moving (the recording lags the page a little).
 */
export function settled(
  samples: Sample[],
  t: number,
  room = 150,
): Sample | undefined {
  const near = samples.filter((s) => Math.abs(s.t - t) <= room);
  if (near.length < 2) return undefined;
  const first = near[0];
  return near.every(
    (s) =>
      same(s.lit, first.lit) &&
      s.left.length === first.left.length &&
      s.left.every((w, i) => same(w, first.left[i])),
  )
    ? first
    : undefined;
}

/** Keeps each wrong look, joins the ones that follow on, and drops a fault
 * seen only once. */
export class Faults {
  private open = new Map<string, Fault>();
  private done: Fault[] = [];
  /** Settled pictures read, and words judged in them. */
  looks = 0;
  judged = 0;
  /** Words seen lit where they should be, chips among them. */
  readonly seen = new Set<string>();
  readonly chips = new Set<string>();

  /** Holds the picture filmed at `t` to what the page said then. */
  look(f: Frame, s: Sample, t = s.t) {
    this.looks++;
    if (s.lit) {
      const lit = s.lit.boxes.map((b) => isLit(f, b));
      if (lit.some((l) => l !== undefined)) {
        this.judged++;
        if (lit.includes(true)) {
          this.seen.add(s.lit.word);
          if (s.lit.chip) this.chips.add(s.lit.word);
          this.right("missing", s.lit);
        } else this.add("missing", s.lit, t);
      }
    }
    for (const w of s.left) {
      if (w.id === s.lit?.id) continue;
      this.judged++;
      if (w.boxes.some((b) => isLit(f, b))) this.add("stale", w, t);
      else this.right("stale", w);
    }
  }

  /** Painted right again: the next wrong look starts a new fault. */
  private right(kind: Fault["kind"], w: Word) {
    const key = `${kind}:${w.id}`;
    const old = this.open.get(key);
    if (old) this.done.push(old);
    this.open.delete(key);
  }

  private add(kind: Fault["kind"], w: Word, t: number) {
    const key = `${kind}:${w.id}`;
    const old = this.open.get(key);
    if (old) {
      old.to = t;
      old.looks++;
    } else
      this.open.set(key, {
        kind,
        word: w.word,
        chip: w.chip,
        from: t,
        to: t,
        looks: 1,
      });
  }

  found(): Fault[] {
    return [...this.done, ...this.open.values()]
      .filter((f) => f.looks > 1)
      .sort((a, b) => a.from - b.from);
  }
}
