/**
 * A painted change of scene (Rob, 2026-12-07): brush strokes scrape the
 * painting back to the page, then the next painting is laid on in strokes.
 *
 * Drawn on a canvas over the scenes. A stroke is a run of bristle dabs along
 * a sweep across the picture; the dabs build a mask, and the mask either
 * takes the old painting away (destination-out) or lets the new one through
 * (source-in). The bristles leave streaks along each sweep, so a half-done
 * change reads as brushwork rather than a wipe.
 */

type Sweep = { pts: [number, number][]; len: number; r: number };

const SCRAPE_MS = 1100;
const REST_MS = 0;
const PAINT_MS = 1500;
const SETTLE_MS = 220;

/** A deterministic random, so every change is brushed the same way. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** One dab of a flat brush: bristles in a column, each a short streak. */
function brushStamp(r: number, seed: number) {
  const c = document.createElement("canvas");
  const size = Math.ceil(r * 2.4);
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const rand = rng(seed);
  g.translate(size / 2, size / 2);
  g.lineCap = "round";
  const bristles = Math.round(r * 1.6);
  for (let i = 0; i < bristles; i++) {
    const y = (rand() * 2 - 1) * r;
    // sparser, thinner and fainter toward the edge of the brush, so a
    // stroke's sides break up into dry streaks
    const edge = 1 - Math.abs(y) / r;
    if (rand() > 0.35 + 0.65 * edge ** 0.5) continue;
    g.globalAlpha = 0.2 + 0.8 * rand() * (0.3 + 0.7 * edge);
    g.lineWidth = Math.max(1, (r / 16) * (0.4 + rand()));
    // ragged at the front and back: bristles of uneven length
    const back = r * (0.15 + 0.5 * rand());
    const front = r * (0.15 + 0.5 * rand());
    g.beginPath();
    g.moveTo(-back, y);
    g.lineTo(front, y + (rand() - 0.5) * r * 0.06);
    g.stroke();
  }
  return c;
}

/** Back-and-forth sweeps that cover a w×h picture, `rows` deep. */
function sweeps(
  w: number,
  h: number,
  rows: number,
  slant: number,
  upward: boolean,
  seed: number,
): Sweep[] {
  const rand = rng(seed);
  const band = h / rows;
  const r = band * 0.8;
  const out: Sweep[] = [];
  for (let k = 0; k < rows; k++) {
    const row = upward ? rows - 1 - k : k;
    const y0 = band * (row + 0.5);
    const ltr = k % 2 === 0;
    const pts: [number, number][] = [];
    const steps = 24;
    const phase = rand() * Math.PI * 2;
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const x = -r + (w + 2 * r) * (ltr ? t : 1 - t);
      const y =
        y0 +
        slant * band * ((ltr ? t : 1 - t) - 0.5) +
        Math.sin(phase + t * Math.PI * 2) * band * 0.12;
      pts.push([x, y]);
    }
    let len = 0;
    for (let j = 1; j < pts.length; j++)
      len += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
    out.push({ pts, len, r });
  }
  return out;
}

/** Lays dabs along the sweeps up to `to` (0–1 of their total length). */
function brusher(mask: CanvasRenderingContext2D, all: Sweep[], seed: number) {
  const total = all.reduce((n, s) => n + s.len, 0);
  const stamp = brushStamp(all[0].r, seed);
  const spacing = all[0].r * 0.14;
  const rand = rng(seed + 7);
  let done = 0; // length already brushed
  return (to: number) => {
    const target = Math.min(1, to) * total;
    while (done < target) {
      // find the sweep and point at `done`
      let at = done;
      let s = 0;
      while (s < all.length - 1 && at > all[s].len) at -= all[s++].len;
      const sw = all[s];
      let j = 1;
      let seg = 0;
      for (; j < sw.pts.length; j++) {
        seg = Math.hypot(
          sw.pts[j][0] - sw.pts[j - 1][0],
          sw.pts[j][1] - sw.pts[j - 1][1],
        );
        if (at <= seg) break;
        at -= seg;
      }
      j = Math.min(j, sw.pts.length - 1);
      const [ax, ay] = sw.pts[j - 1];
      const [bx, by] = sw.pts[j];
      const f = seg ? at / seg : 0;
      const x = ax + (bx - ax) * f;
      const y = ay + (by - ay) * f;
      // the brush loads at the start of a sweep and runs dry at the end
      const along =
        (done - all.slice(0, s).reduce((n, q) => n + q.len, 0)) / sw.len;
      const press =
        (0.7 + 0.3 * Math.sin(Math.PI * Math.min(1, along * 1.2))) *
        (0.92 + 0.08 * Math.sin(along * 23 + s) * Math.sin(along * 9 + 2 * s));
      mask.save();
      mask.translate(x, y + (rand() - 0.5) * sw.r * 0.08);
      mask.rotate(Math.atan2(by - ay, bx - ax) + (rand() - 0.5) * 0.06);
      mask.scale(press, press);
      mask.drawImage(stamp, -stamp.width / 2, -stamp.height / 2);
      mask.restore();
      done += spacing;
    }
  };
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/**
 * Runs one change on `canvas`, from the painting in `from` to the one in `to`.
 * Call `cover()` with the canvas showing `from` before the images swap, then
 * `run()`; it resolves when `to` is fully painted. `cancel()` stops it.
 */
export function brushWipe(
  canvas: HTMLCanvasElement,
  from: HTMLImageElement,
  to: HTMLImageElement,
  seed: number,
) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.round(canvas.clientWidth * dpr);
  const h = Math.round(canvas.clientHeight * dpr);
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = w;
  maskCanvas.height = h;
  const mask = maskCanvas.getContext("2d")!;
  let frame = 0;

  const cover = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(from, 0, 0, w, h);
  };

  const run = () =>
    new Promise<void>((done) => {
      const scrape = brusher(mask, sweeps(w, h, 4, 0.5, true, seed), seed);
      let paint: ReturnType<typeof brusher> | null = null;
      const start = performance.now();
      const tick = (now: number) => {
        const t = now - start;
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, w, h);
        if (t < SCRAPE_MS) {
          scrape(ease(t / SCRAPE_MS));
          ctx.drawImage(from, 0, 0, w, h);
          ctx.globalCompositeOperation = "destination-out";
          ctx.drawImage(maskCanvas, 0, 0);
        } else if (t < SCRAPE_MS + REST_MS) {
          // the page, bare for a moment
        } else {
          if (!paint) {
            mask.clearRect(0, 0, w, h);
            paint = brusher(
              mask,
              sweeps(w, h, 5, -0.4, false, seed + 1),
              seed + 1,
            );
          }
          const p = (t - SCRAPE_MS - REST_MS) / PAINT_MS;
          paint(ease(Math.min(1, p)));
          ctx.drawImage(maskCanvas, 0, 0);
          ctx.globalCompositeOperation = "source-in";
          ctx.drawImage(to, 0, 0, w, h);
          if (p >= 1) {
            // fill the last gaps between bristles
            const s = Math.min(1, (p - 1) * (PAINT_MS / SETTLE_MS));
            ctx.globalCompositeOperation = "source-over";
            ctx.globalAlpha = s;
            ctx.drawImage(to, 0, 0, w, h);
            if (s >= 1) return done();
          }
        }
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });

  const cancel = () => cancelAnimationFrame(frame);
  const clear = () => ctx.clearRect(0, 0, w, h);
  return { cover, run, cancel, clear };
}
