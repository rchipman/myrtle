import { expect, test } from "@playwright/test";

/**
 * A stop's first card (where-we-are-when): its `when` sits under the title,
 * the bridge starts at the margin past the drop cap, and a card with more
 * below its fold fades at its foot.
 */
for (const width of [1280, 390]) {
  test(`the when shows under the title, ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto("/path/the-ark-disappears");
    await expect(page.getByText("587 or 586 BC (debated)")).toBeVisible();
  });
}

test("a card with more below fades at its foot at 390", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await page.goto("/path/the-ark-disappears");
  const scroll = page.locator("[data-more]");
  await expect(scroll).toHaveCount(1);
  await scroll.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect(page.locator("[data-more]")).toHaveCount(0);
});

test("the bridge clears the drop cap at 1280", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/path/no-room");
  const bridge = page.locator('[data-said="bridge-before"]');
  await expect(bridge).toHaveClass(/clear-both/);
});
