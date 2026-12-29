/**
 * A QR code for a web address (group-handout-qr, idea-one-page-print), worked
 * out where the page is built, so nothing is fetched and no script reaches
 * the reader.
 *
 * Three sizes, the smallest that holds the text, all at error level M, which
 * still reads with about 15% of it smudged: the group plan's address fits
 * version 3, and a key idea's (81 bytes at the longest) needs up to version 5.
 * The two larger ones split their bytes into two blocks. The mask is always
 * the first of the eight: a reader accepts any, and the tests decode the
 * result.
 */

/** Squares a side, then each block's data and correction bytes. */
export const QR_VERSIONS = [
  { size: 29, blocks: 1, data: 44, check: 26 },
  { size: 33, blocks: 2, data: 32, check: 18 },
  { size: 37, blocks: 2, data: 43, check: 24 },
] as const;
type Version = (typeof QR_VERSIONS)[number];

/** The mode and the length take 12 bits, and the end mark 4. */
const maxText = (v: Version) => v.blocks * v.data - 2;

function versionFor(bytes: number): Version {
  const v = QR_VERSIONS.find((v) => bytes <= maxText(v));
  if (!v)
    throw new Error(
      `QR text is over ${maxText(QR_VERSIONS[2])} bytes: ${bytes}`,
    );
  return v;
}

/** Level M with mask 0, with its own check bits (ISO/IEC 18004, 7.9). */
const FORMAT = 0b101010000010010;

/** Multiply in GF(256), the field QR's Reed-Solomon codes use. */
export function gfMultiply(a: number, b: number): number {
  let product = 0;
  for (let bit = 7; bit >= 0; bit--) {
    product = (product << 1) ^ ((product >> 7) * 0x11d);
    if ((b >> bit) & 1) product ^= a;
  }
  return product;
}

/** The correction bytes: the remainder of the data over the generator. */
function checkBytes(data: number[], count: number): number[] {
  // the generator's coefficients after its leading 1, highest first
  let generator = [1];
  let root = 1;
  for (let i = 0; i < count; i++) {
    const r = root;
    generator = [...generator, 0].map(
      (c, j) => c ^ (j > 0 ? gfMultiply(generator[j - 1], r) : 0),
    );
    root = gfMultiply(root, 2);
  }
  const rest = new Array<number>(count).fill(0);
  for (const byte of data) {
    const factor = byte ^ rest.shift()!;
    rest.push(0);
    for (let i = 0; i < count; i++)
      rest[i] ^= gfMultiply(generator[i + 1], factor);
  }
  return rest;
}

/** The text as data bytes: byte mode, its length, the text, then padding. */
function dataBytes(bytes: number[], count: number): number[] {
  const hex =
    "4" +
    [bytes.length, ...bytes]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("") +
    "0";
  const data = hex.match(/../g)!.map((h) => parseInt(h, 16));
  for (let pad = 0xec; data.length < count; pad ^= 0xec ^ 0x11) data.push(pad);
  return data;
}

/** The blocks' bytes in turn: every block's first, every block's second. */
const interleave = (blocks: number[][]) =>
  blocks[0].flatMap((_, i) => blocks.map((b) => b[i]));

/** The code's squares by row, true where black. */
export function qrModules(text: string): boolean[][] {
  const encoded = [...new TextEncoder().encode(text)];
  const version = versionFor(encoded.length);
  const size: number = version.size;
  const grid: (boolean | undefined)[][] = Array.from({ length: size }, () =>
    new Array<boolean | undefined>(size).fill(undefined),
  );
  const set = (row: number, col: number, black: boolean) => {
    if (row >= 0 && col >= 0 && row < size && col < size)
      grid[row][col] = black;
  };

  // the timing lines, then the three corner eyes with their white borders
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [row, col] of [
    [3, 3],
    [3, size - 4],
    [size - 4, 3],
  ])
    for (let y = -4; y <= 4; y++)
      for (let x = -4; x <= 4; x++) {
        const ring = Math.max(Math.abs(x), Math.abs(y));
        set(row + y, col + x, ring !== 2 && ring !== 4);
      }
  // the small eye by the fourth corner
  for (let y = -2; y <= 2; y++)
    for (let x = -2; x <= 2; x++)
      set(size - 7 + y, size - 7 + x, Math.max(Math.abs(x), Math.abs(y)) !== 1);

  // the format, written twice, and the square that is always black
  for (let i = 0; i < 15; i++) {
    const black = ((FORMAT >> i) & 1) === 1;
    if (i < 8) {
      set(i < 6 ? i : i + 1, 8, black);
      set(8, size - 1 - i, black);
    } else {
      set(8, i === 8 ? 7 : 14 - i, black);
      set(size - 15 + i, 8, black);
    }
  }
  set(size - 8, 8, true);

  // the bytes, in two-wide columns from the right, up then down, masked
  const data = dataBytes(encoded, version.blocks * version.data);
  const blocks = Array.from({ length: version.blocks }, (_, i) =>
    data.slice(i * version.data, (i + 1) * version.data),
  );
  const bits = [
    ...interleave(blocks),
    ...interleave(blocks.map((b) => checkBytes(b, version.check))),
  ].flatMap((byte) => [7, 6, 5, 4, 3, 2, 1, 0].map((i) => (byte >> i) & 1));
  let next = 0;
  let up = true;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let i = 0; i < size; i++) {
      const row = up ? size - 1 - i : i;
      for (const col of [right, right - 1])
        if (grid[row][col] === undefined)
          grid[row][col] = (bits[next++] ?? 0) !== ((row + col) % 2 ? 0 : 1);
    }
    up = !up;
  }
  return grid.map((row) => row.map(Boolean));
}

/** The code as one SVG path, a unit a square, runs of black joined, and how
 * many squares a side it has. */
export function qrPath(text: string): { size: number; path: string } {
  const modules = qrModules(text);
  const path = modules
    .flatMap((row, y) =>
      [
        ...row
          .map((black) => (black ? "1" : "0"))
          .join("")
          .matchAll(/1+/g),
      ].map(
        (run) => `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`,
      ),
    )
    .join("");
  return { size: modules.length, path };
}
