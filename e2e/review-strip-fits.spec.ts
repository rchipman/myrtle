import { expect, test } from "@playwright/test";

/**
 * The Review state strip takes its room from a page that fills the screen, so
 * the page's bottom bar stays on the screen. It used to push a Path stop's
 * Back, Play and Next down by its own height, under the buttons an in-app
 * browser floats at the foot of an iPhone (play-dead-on-iphone).
 */
test.skip(
  /myrtlebible\.org/.test(process.env.BASE_URL ?? ""),
  "the live site has no review states",
);

for (const [width, height] of [
  [390, 676],
  [320, 568],
  [844, 390],
  [1280, 900],
] as const) {
  for (const path of [
    "/path/in-the-beginning",
    "/read/genesis/open/good-world",
    "/path",
  ]) {
    test(`${path} ends at the screen's foot under the strip, ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto(`/tfl/state?preset=new-reader&to=${path}`);
      await page.waitForURL(`**${path}*`);
      await expect(
        page.getByRole("button", { name: "Back to my own reading" }),
      ).toBeVisible();
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollHeight - innerHeight,
          ),
        )
        .toBeLessThanOrEqual(0);
    });
  }
}
