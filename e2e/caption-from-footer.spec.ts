import { expect, test } from "@playwright/test";

/**
 * The narrator's caption comes out of the stop's footer
 * (narration-caption-from-footer, Rob: "slide from under the footer rather
 * than over top of it"): its wrapper sits on the footer's top edge and clips
 * there, and the band starts tucked a full height below it, so no part of it
 * is drawn over the footer.
 */
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
  viewport: { width: 1280, height: 800 },
});

test("the caption rises from behind the footer's top edge", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.includes("/audio/paths/")) this.playbackRate = 2;
      return play.call(this);
    };
  });
  await page.goto("/path/abrahams-call");
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
  await page.waitForTimeout(1500);
  const wrap = page.locator(".narr-band-tuck").first();
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  await expect(wrap.locator(".narr-band[data-shown]")).toBeVisible({
    timeout: 90_000,
  });
  // clipped along its foot, which is the footer's top edge
  const clip = await wrap.evaluate((el) => getComputedStyle(el).clipPath);
  expect(clip).toMatch(/inset\(-\d+px -\d+px 0px\)/);
  // the footer: the box the wrapper is placed against (bottom: 100%)
  const foot = await wrap.evaluate(
    (el) => (el as HTMLElement).offsetParent!.getBoundingClientRect().top,
  );
  const bottom = (await wrap.boundingBox())!;
  expect(Math.abs(bottom.y + bottom.height - foot)).toBeLessThan(2);
  // reaching its place, the band is wholly above the footer
  const band = wrap.locator(".narr-band");
  await expect
    .poll(async () => {
      const b = (await band.boundingBox())!;
      return b.y + b.height <= foot + 1;
    })
    .toBe(true);
});
