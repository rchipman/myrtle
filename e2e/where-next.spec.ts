import { expect, test } from "@playwright/test";
import { chooseMode } from "./choose-mode";

/**
 * Where next (side-stop-handoff-choice): a road stop whose close offers a
 * side stop ends on one more slide, a card for each side stop and one for
 * the road on; no Side stop buttons in the footer. A stop with no side stop
 * ends as before.
 */
for (const width of [390, 1280]) {
  test.describe(`${width}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await chooseMode(page, "scholar");
    });

    test("meant-for-good ends on Where next with Job and the road on", async ({
      page,
    }) => {
      await page.goto("/path/meant-for-good#where-next");
      const list = page.locator("[data-where-next]");
      await expect(list).toBeVisible();
      await expect(list.locator("[data-side-stop]")).toHaveCount(1);
      await expect(list.locator("[data-road-on]")).toHaveCount(1);
      // the road card is the footer's button, so it slides to the board
      await list.locator("[data-road-on]").dispatchEvent("click");
      // off this stop before the way back, or the next goto is only a hash
      await expect(page).toHaveURL(/\/path\/?([?#].*)?$/, { timeout: 15_000 });
      await page.goto("/path/meant-for-good#where-next");
      await list.locator("[data-side-stop]").click();
      await expect(page).toHaveURL(/\/path\/job-and-the-whirlwind/);
    });

    test("no Side stop button in the footer on Reflect", async ({ page }) => {
      await page.goto("/path/meant-for-good#reflect");
      await expect(page.locator("[data-listen]").first()).toBeVisible();
      const outside = await page
        .locator("a[data-side-stop]")
        .evaluateAll(
          (els) => els.filter((e) => !e.closest("[data-where-next]")).length,
        );
      expect(outside).toBe(0);
    });

    test("a stop with no side stop ends on its stamp", async ({ page }) => {
      await page.goto("/path/in-the-beginning#stamp");
      await expect(page.locator("[data-where-next]")).toHaveCount(0);
      // the road on is the stamp slide's own button
      await expect(page.locator("button[data-go-on]")).toHaveCount(1);
    });
  });
}
