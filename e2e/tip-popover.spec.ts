import { expect, test } from "@playwright/test";

/**
 * The shared tooltip steps aside for a popover (tooltip-hide-on-open): a
 * button that opens one loses its tip when it opens, and doesn't show it
 * again while the popover stays open.
 */
test.use({ viewport: { width: 1280, height: 900 } });

test("opening the sound menu hides the sound button's tip", async ({
  page,
}) => {
  await page.goto("/bible/gen/3");
  await page.getByRole("button", { name: /Listen and read along/ }).click();
  const button = page
    .locator("button[data-tip][popovertarget]:visible")
    .first();
  await button.hover();
  await expect(page.getByRole("tooltip")).toBeVisible();
  await button.click();
  await expect(
    page.locator("#" + (await button.getAttribute("popovertarget"))),
  ).toBeVisible();
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  // still there, the pointer moving over it again shows nothing
  await page.mouse.move(0, 0);
  await button.hover();
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  // moving straight from a neighbour's tip back to it leaves no tip up
  const next = page.locator("button[data-tip]:visible").nth(1);
  await next.hover();
  await expect(page.getByRole("tooltip")).toBeVisible();
  await button.hover();
  await expect(page.getByRole("tooltip")).toHaveCount(0);
});
