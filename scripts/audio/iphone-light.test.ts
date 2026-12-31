import { describe, expect, it } from "vitest";
import {
  Faults,
  isLit,
  settled,
  type Frame,
  type Sample,
  type Word,
} from "./iphone-light";

const PAPER = [250, 246, 238];
const TINT = [214, 201, 176];
const INK = [120, 90, 20];

/** Paper with lines of "letters", and a wash behind the words given. */
function page(washed: Word[]): Frame {
  const width = 200;
  const height = 120;
  const data = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const wash = washed.some((w) =>
        w.boxes.some(
          (b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h,
        ),
      );
      const ink = y % 30 > 10 && y % 30 < 22 && x % 5 === 0;
      data.set(ink ? [40, 36, 30] : wash ? TINT : PAPER, (y * width + x) * 3);
    }
  return { width, height, data };
}
const word = (id: number, x: number, y: number, chip = false): Word => ({
  id,
  word: `word${id}`,
  chip,
  boxes: [{ x, y, w: 40, h: 18 }],
});
const a = word(1, 10, 36);
const b = word(2, 60, 36);

describe("the word light in a recording", () => {
  it("tells a lit word from an unlit one, and gives no answer off screen", () => {
    expect(isLit(page([a]), a.boxes[0])).toBe(true);
    expect(isLit(page([a]), b.boxes[0])).toBe(false);
    expect(isLit(page([a]), { x: 10, y: 400, w: 40, h: 18 })).toBe(undefined);
  });

  it("doesn't take a thin bold letter's ink for the light", () => {
    const f = page([]);
    // a bold "I": a stem and serifs over most of a narrow box
    for (let y = 38; y < 52; y++)
      for (let x = 12; x < 17; x++) f.data.set(INK, (y * f.width + x) * 3);
    expect(isLit(f, { x: 10, y: 36, w: 8, h: 18 })).toBe(false);
  });

  it("finds nothing wrong when only the word being said is lit", () => {
    const f = new Faults();
    for (const t of [0, 100, 200]) f.look(page([b]), { t, lit: b, left: [a] });
    expect(f.found()).toEqual([]);
    expect([...f.seen]).toEqual(["word2"]);
  });

  it("finds a word left lit after the voice moved on, once for its whole stay", () => {
    const f = new Faults();
    for (const t of [0, 100, 200])
      f.look(page([a, b]), { t, lit: b, left: [a] });
    expect(f.found()).toMatchObject([
      { kind: "stale", word: "word1", from: 0, to: 200, looks: 3 },
    ]);
  });

  it("finds a chip that isn't lit while it is said", () => {
    const chip = word(3, 10, 66, true);
    const f = new Faults();
    for (const t of [0, 100]) f.look(page([]), { t, lit: chip, left: [] });
    expect(f.found()).toMatchObject([
      { kind: "missing", word: "word3", chip: true },
    ]);
  });

  it("lets one odd picture go", () => {
    const f = new Faults();
    f.look(page([a, b]), { t: 0, lit: b, left: [a] });
    f.look(page([b]), { t: 100, lit: b, left: [a] });
    expect(f.found()).toEqual([]);
    // nor two of them with a right one between
    f.look(page([a, b]), { t: 200, lit: b, left: [a] });
    expect(f.found()).toEqual([]);
  });

  it("judges no picture while the light or the page is moving", () => {
    const at = (t: number, lit: Word, left: Word[] = []): Sample => ({
      t,
      lit,
      left,
    });
    const still = [at(0, a), at(50, a), at(100, a), at(150, a)];
    expect(settled(still, 75)?.lit?.id).toBe(1);
    expect(settled([...still, at(200, b)], 75)).toBe(undefined);
    const moved = { ...a, boxes: [{ ...a.boxes[0], y: 30 }] };
    expect(settled([at(0, a), at(50, moved)], 25)).toBe(undefined);
    expect(settled(still, 900)).toBe(undefined);
  });
});
