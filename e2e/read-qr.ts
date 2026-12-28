import { gfMultiply } from "../src/lib/qr";

/**
 * Reads a version 3 QR code's squares back to its text, for the tests of
 * src/lib/qr.ts. It takes the format from the code itself and refuses one
 * whose correction bytes don't match, so a single wrong square fails.
 */
export function readQr(modules: boolean[][]): string {
  const size = modules.length;
  if (size !== 29) throw new Error(`not a version 3 code: ${size} squares`);

  // the format beside the top left eye: error level, mask, check bits
  const format = [
    ...[0, 1, 2, 3, 4, 5, 7, 8].map((col) => modules[8][col]),
    ...[7, 5, 4, 3, 2, 1, 0].map((row) => modules[row][8]),
  ].reduce((bits, black) => bits * 2 + Number(black), 0);
  if (format !== 0b101010000010010)
    throw new Error(`format ${format.toString(2)} is not level M, mask 0`);

  const fixed = (row: number, col: number) =>
    row === 6 ||
    col === 6 ||
    (row < 9 && (col < 9 || col > 20)) ||
    (row > 20 && col < 9) ||
    (row > 19 && row < 25 && col > 19 && col < 25);
  let bits = "";
  // right to left in pairs, stepping over the timing column
  [28, 26, 24, 22, 20, 18, 16, 14, 12, 10, 8, 5, 3, 1].forEach(
    (right, pair) => {
      for (let i = 0; i < size; i++) {
        const row = pair % 2 ? i : size - 1 - i;
        for (const col of [right, right - 1])
          if (!fixed(row, col))
            bits += modules[row][col] !== ((row + col) % 2 === 0) ? "1" : "0";
      }
    },
  );
  const bytes = bits.match(/.{8}/g)!.map((b) => parseInt(b, 2));
  if (bytes.length !== 70) throw new Error(`${bytes.length} bytes, not 70`);

  // a whole code is a multiple of the generator: zero at each of its roots
  for (let i = 0, root = 1; i < 26; i++, root = gfMultiply(root, 2))
    if (bytes.reduce((sum, byte) => gfMultiply(sum, root) ^ byte, 0) !== 0)
      throw new Error("the correction bytes don't match the text");

  if (bits.slice(0, 4) !== "0100") throw new Error("not byte mode");
  const length = parseInt(bits.slice(4, 12), 2);
  const text = bits.slice(12, 12 + length * 8).match(/.{8}/g) ?? [];
  return new TextDecoder().decode(
    Uint8Array.from(text.map((b) => parseInt(b, 2))),
  );
}
