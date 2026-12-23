import { expect, test } from "@playwright/test";
import { chooseMode } from "./choose-mode";

/**
 * A reader with no mode chosen is asked once, at the first checkpoint, to be
 * a Scholar or an Explorer; an Explorer's stops leave the checkpoint parts
 * out (narration-quiz-invite).
 */
const STOP = "/path/in-the-beginning";
const parts = (page: import("@playwright/test").Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("[data-step]")].map((e) => e.id),
  );

test("no mode chosen: the first checkpoint offers the choice, once", async ({
  page,
}) => {
  await page.goto(`${STOP}#check-1`);
  await expect(page.locator("[data-mode-offer]:visible")).toBeVisible();
  // Continue waits for the choice, as it waits for an answer
  await expect(
    page.locator('[data-mode-offer][data-flow-wait="1"]:visible'),
  ).toHaveCount(1);
  await page.getByRole("button", { name: "Take the Scholar’s path" }).click();
  await expect(page.locator("[data-mode-offer]:visible")).toHaveCount(0);
  expect(await parts(page)).toContain("check-1");
  await page.reload();
  await expect(page.locator("[data-mode-offer]:visible")).toHaveCount(0);
});

test("choosing to explore drops the checkpoint parts", async ({ page }) => {
  await page.goto(`${STOP}#check-1`);
  await page.getByRole("button", { name: "Just explore" }).click();
  await expect
    .poll(async () => (await parts(page)).some((id) => id.startsWith("check-")))
    .toBe(false);
});

test("a Scholar keeps every checkpoint, and is not offered the choice", async ({
  page,
}) => {
  await chooseMode(page, "scholar");
  await page.goto(`${STOP}#check-1`);
  await expect(page.locator("[data-mode-offer]:visible")).toHaveCount(0);
  expect(await parts(page)).toContain("check-1");
});
