/**
 * A QR code for a short web address (group-handout-qr), worked out where the
 * page is built, so nothing is fetched and no script reaches the reader.
 *
 * One size only: version 3 (29 squares a side) at error level M, which holds
 * 42 bytes and still reads with about 15% of it smudged. That is one block of
 * 44 data and 26 correction bytes, so none of the larger sizes' tables are
 * needed. The mask is always the first of the eight: a reader accepts any,
 * and the tests decode the result.
 */

export const QR_SIZE = 29;
const DATA_BYTES = 44;
const CHECK_BYTES = 26;
const MAX_TEXT_BYTES = 42;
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
function checkBytes(data: number[]): number[] {
  // the generator's coefficients after its leading 1, highest first
  let generator = [1];
  let root = 1;
  for (let i = 0; i < CHECK_BYTES; i++) {
    const r = root;
    generator = [...generator, 0].map(
      (c, j) => c ^ (j > 0 ? gfMultiply(generator[j - 1], r) : 0),
    );
    root = gfMultiply(root, 2);
  }
  const rest = new Array<number>(CHECK_BYTES).fill(0);
  for (const byte of data) {
    const factor = byte ^ rest.shift()!;
    rest.push(0);
    for (let i = 0; i < CHECK_BYTES; i++)
      rest[i] ^= gfMultiply(generator[i + 1], factor);
  }
  return rest;
}

/** The text as data bytes: byte mode, its length, the text, then padding. */
function dataBytes(text: string): number[] {
  const bytes = [...new TextEncoder().encode(text)];
  if (bytes.length > MAX_TEXT_BYTES)
    throw new Error(`QR text is over ${MAX_TEXT_BYTES} bytes: ${text}`);
  const hex =
    "4" +
    [bytes.length, ...bytes]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("") +
    "0";
  const data = hex.match(/../g)!.map((h) => parseInt(h, 16));
  for (let pad = 0xec; data.length < DATA_BYTES; pad ^= 0xec ^ 0x11)
    data.push(pad);
  return data;
}

/** The code's squares by row, true where black. */
export function qrModules(text: string): boolean[][] {
  const grid: (boolean | undefined)[][] = Array.from({ length: QR_SIZE }, () =>
    new Array<boolean | undefined>(QR_SIZE).fill(undefined),
  );
  const set = (row: number, col: number, black: boolean) => {
    if (row >= 0 && col >= 0 && row < QR_SIZE && col < QR_SIZE)
      grid[row][col] = black;
  };

  // the timing lines, then the three corner eyes with their white borders
  for (let i = 0; i < QR_SIZE; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [row, col] of [
    [3, 3],
    [3, QR_SIZE - 4],
    [QR_SIZE - 4, 3],
  ])
    for (let y = -4; y <= 4; y++)
      for (let x = -4; x <= 4; x++) {
        const ring = Math.max(Math.abs(x), Math.abs(y));
        set(row + y, col + x, ring !== 2 && ring !== 4);
      }
  // the small eye by the fourth corner
  for (let y = -2; y <= 2; y++)
    for (let x = -2; x <= 2; x++)
      set(22 + y, 22 + x, Math.max(Math.abs(x), Math.abs(y)) !== 1);

  // the format, written twice, and the square that is always black
  for (let i = 0; i < 15; i++) {
    const black = ((FORMAT >> i) & 1) === 1;
    if (i < 8) {
      set(i < 6 ? i : i + 1, 8, black);
      set(8, QR_SIZE - 1 - i, black);
    } else {
      set(8, i === 8 ? 7 : 14 - i, black);
      set(QR_SIZE - 15 + i, 8, black);
    }
  }
  set(QR_SIZE - 8, 8, true);

  // the bytes, in two-wide columns from the right, up then down, masked
  const data = dataBytes(text);
  const bits = [...data, ...checkBytes(data)].flatMap((byte) =>
    [7, 6, 5, 4, 3, 2, 1, 0].map((i) => (byte >> i) & 1),
  );
  let next = 0;
  let up = true;
  for (let right = QR_SIZE - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let i = 0; i < QR_SIZE; i++) {
      const row = up ? QR_SIZE - 1 - i : i;
      for (const col of [right, right - 1])
        if (grid[row][col] === undefined)
          grid[row][col] = (bits[next++] ?? 0) !== ((row + col) % 2 ? 0 : 1);
    }
    up = !up;
  }
  return grid.map((row) => row.map(Boolean));
}

/** The code as one SVG path, a unit a square, runs of black joined. */
export function qrPath(text: string): string {
  return qrModules(text)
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
}
