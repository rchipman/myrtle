import { expect, test } from "@playwright/test";
import { chooseMode } from "./choose-mode";

/**
 * When the narration waits (paused, or at a stop for the reader), its caption
 * band stays up, then slides away at the reader's next tap or scroll; Play
 * brings the next part's band back (narration-caption-away-on-wait).
 */
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

for (const width of [390, 1280]) {
  test.describe(`${width}`, () => {
    for (const action of ["tap", "scroll"] as const) {
      test(`a pause's caption slides away at a ${action}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await chooseMode(page, "scholar");
        await page.goto("/path/flood-and-tower");
        await page.waitForTimeout(2500);
        const band = page.locator('[aria-label="The narrator"][data-shown]');
        await page.locator('[data-listen] button[aria-label="Play"]').click();
        await expect(band).toHaveCount(1, { timeout: 90_000 });
        await page
          .locator('[data-listen] button[aria-label="Pause"]')
          .dispatchEvent("click");
        // still up after the pause
        await page.waitForTimeout(600);
        await expect(band).toHaveCount(1);
        if (action === "tap") await page.mouse.click(width / 2, 120);
        else await page.mouse.wheel(0, 200);
        await expect(band).toHaveCount(0);
        // Play goes on; the band comes back with a part that has a caption
        await page
          .locator('[data-listen] button[aria-label="Play"]')
          .dispatchEvent("click");
        await expect(
          page.locator('[data-listen] button[aria-label="Pause"]'),
        ).toBeVisible();
      });
    }
  });
}
