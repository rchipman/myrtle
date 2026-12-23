import { expect, test } from "@playwright/test";

/**
 * Every Path slide centres its content (path-slides-centred, Rob: "vertically
 * center all the slides"): a short card with a deck line pinned under the bar
 * has its body centred in the space below the pin; a card taller than its
 * frame starts right under the pin and scrolls.
 */
async function gapUnderPin(page: import("@playwright/test").Page) {
  await page.goto("/path/abrahams-call");
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
  await page
    .getByRole("button", { name: /^Continue/ })
    .first()
    .click();
  const pin = page.getByText(/^From the .* deck/).first();
  await expect(pin).toBeVisible();
  const head = page.locator("section[data-step]:not([hidden]) h2").first();
  await expect(head).toBeVisible();
  const p = (await pin.boundingBox())!;
  const h = (await head.boundingBox())!;
  return h.y - (p.y + p.height);
}

test("a short pinned card is centred below its pin, 1280", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  expect(await gapUnderPin(page)).toBeGreaterThan(60);
});

test("a card taller than its frame starts under the pin, 390", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 520 });
  expect(await gapUnderPin(page)).toBeLessThan(60);
});
