/**
 * What a 16:9 band shows of a picture: object-fit: cover with
 * object-position at the picture's focus (as OutsidePicture crops a path
 * stop's picture). Used by check:path-pictures for its contact sheet.
 */
export const BAND = 16 / 9;

/** The band's box in the picture's own pixels. */
export function bandBox(
  w: number,
  h: number,
  [fx, fy]: [number, number] = [0.5, 0.5],
) {
  if (w / h > BAND) {
    const bw = Math.round(h * BAND);
    return { left: Math.round((w - bw) * fx), top: 0, width: bw, height: h };
  }
  const bh = Math.round(w / BAND);
  return { left: 0, top: Math.round((h - bh) * fy), width: w, height: bh };
}

/** How many bits differ between two difference hashes (strings of 0 and 1). */
export function distance(a: string, b: string) {
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return d;
}
