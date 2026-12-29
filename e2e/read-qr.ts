import { gfMultiply, QR_VERSIONS } from "../src/lib/qr";

/**
 * Reads one of our QR codes' squares back to its text, for the tests of
 * src/lib/qr.ts. It takes the format from the code itself and refuses one
 * whose correction bytes don't match, so a single wrong square fails.
 */
export function readQr(modules: boolean[][]): string {
  const size = modules.length;
  const version = QR_VERSIONS.find((v) => v.size === size);
  if (!version) throw new Error(`not a size we make: ${size} squares`);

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
    (row < 9 && (col < 9 || col > size - 9)) ||
    (row > size - 9 && col < 9) ||
    (row > size - 10 && row < size - 4 && col > size - 10 && col < size - 4);
  let bits = "";
  // right to left in pairs, stepping over the timing column
  const rights = [];
  for (let right = size - 1; right > 0; right -= 2)
    rights.push(right <= 6 ? right - 1 : right);
  rights.forEach((right, pair) => {
    for (let i = 0; i < size; i++) {
      const row = pair % 2 ? i : size - 1 - i;
      for (const col of [right, right - 1])
        if (!fixed(row, col))
          bits += modules[row][col] !== ((row + col) % 2 === 0) ? "1" : "0";
    }
  });
  const bytes = bits.match(/.{8}/g)!.map((b) => parseInt(b, 2));
  const total = version.blocks * (version.data + version.check);
  if (bytes.length !== total)
    throw new Error(`${bytes.length} bytes, not ${total}`);

  // the blocks' bytes come in turn; a whole block is a multiple of the
  // generator: zero at each of its roots
  const blocks = Array.from({ length: version.blocks }, (_, b) =>
    bytes.filter((_, i) => i % version.blocks === b),
  );
  for (const block of blocks)
    for (
      let i = 0, root = 1;
      i < version.check;
      i++, root = gfMultiply(root, 2)
    )
      if (block.reduce((sum, byte) => gfMultiply(sum, root) ^ byte, 0) !== 0)
        throw new Error("the correction bytes don't match the text");

  const data = blocks
    .flatMap((b) => b.slice(0, version.data))
    .map((b) => b.toString(2).padStart(8, "0"))
    .join("");
  if (data.slice(0, 4) !== "0100") throw new Error("not byte mode");
  const length = parseInt(data.slice(4, 12), 2);
  const text = data.slice(12, 12 + length * 8).match(/.{8}/g) ?? [];
  return new TextDecoder().decode(
    Uint8Array.from(text.map((b) => parseInt(b, 2))),
  );
}
