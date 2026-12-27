import sharp from "sharp";
import { expect, test } from "vitest";
import { trimMount } from "./commons";

/** A 400x300 white sheet with a brown picture laid on it. */
const sheet = (left: number, top: number, width: number, height: number) =>
  sharp({
    create: { width: 400, height: 300, channels: 3, background: "#fff" },
  })
    .composite([
      {
        input: { create: { width, height, channels: 3, background: "#875" } },
        left,
        top,
      },
    ])
    .removeAlpha()
    .png()
    .toBuffer();

test("a white mount on all four sides is cut off", async () => {
  const { data, info } = await sharp(
    await trimMount(await sheet(8, 6, 384, 288)),
  )
    .raw()
    .toBuffer({ resolveWithObject: true });
  expect(info.width).toBeLessThan(384);
  expect(info.width).toBeGreaterThan(370);
  expect(info.height).toBeGreaterThan(274);
  expect(data.every((v) => v < 238)).toBe(true);
});

test("white on one side only is the picture's own sky", async () => {
  const meta = await sharp(
    await trimMount(await sheet(0, 40, 400, 260)),
  ).metadata();
  expect([meta.width, meta.height]).toEqual([400, 300]);
});
