import { describe, expect, it } from "vitest";
import { CAPTION_GAP, leafOf, phoneFit } from "./phone-lift";

const PAGE = { w: 260, h: 370 };

describe("phoneFit", () => {
  // upright, small, and on its side, with a caption and with the support note
  const screens = [
    [390, 844],
    [360, 640],
    [320, 568],
    [844, 390],
    [640, 360],
  ];
  for (const [w, h] of screens)
    for (const caption of [72, 110])
      it(`keeps the page and a ${caption}px caption 12px inside ${w} by ${h}`, () => {
        const { fit, dy } = phoneFit(PAGE, { w, h }, caption);
        const top = (h - PAGE.h * fit) / 2 + dy;
        const bottom = top + PAGE.h * fit + CAPTION_GAP + caption;
        expect((w - PAGE.w * fit) / 2).toBeGreaterThanOrEqual(12);
        expect(top).toBeGreaterThanOrEqual(12);
        expect(bottom).toBeLessThanOrEqual(h - 12);
      });
});

it("finds the leaf that shows a page, both sides of a spread alike", () => {
  expect([0, 1, 2, 3, 4].map(leafOf)).toEqual([0, 1, 1, 2, 2]);
});
