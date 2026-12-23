import { expect, test } from "@playwright/test";
import { chooseMode } from "./choose-mode";

/**
 * Path, reader, back: the Go further card looks the same when the reader
 * returns from Read it in Scripture as when they left (Rob, 2026-12-18: the
 * card came back scrolled, its heading jammed against its top edge).
 * Answers are Ruth's first idea ("Wherever you go"): A, C, B.
 */
test("Go further looks the same after the reader and back", async ({
  page,
}) => {
  await chooseMode(page, "scholar");
  await page.goto("/path/ruth-chooses#check-1");
  for (const pick of [0, 2, 1]) {
    await page
      .locator("#check-1 button:visible")
      .filter({ hasText: /^[ABC][A-Z]/ })
      .nth(pick)
      .click();
    await page
      .getByRole("button", { name: /^(Next question|See how you did)/ })
      .click();
  }
  // the card celebration closes first
  await page
    .getByRole("button", { name: /^Close$/ })
    .last()
    .click();
  // Go further is the part after the quiz (go-further-for-everyone)
  await page.getByRole("button", { name: /^Continue/ }).click();
  const frame = page.locator(".focus-card").first();
  const heading = page.getByRole("heading", { name: "Go further" });
  await expect(heading).toBeVisible();
  await page.waitForTimeout(1000); // the card's own settling
  const before = {
    frame: await frame.boundingBox(),
    heading: await heading.boundingBox(),
  };

  await page
    .getByRole("link", { name: /Read it in Scripture/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/bible\/ruth\/1#passage-/);
  await page.goBack();
  await expect(heading).toBeVisible();
  await page.waitForTimeout(500);

  const after = {
    frame: await frame.boundingBox(),
    heading: await heading.boundingBox(),
  };
  expect(after.frame?.y).toBeCloseTo(before.frame!.y, 0);
  expect(after.heading?.y).toBeCloseTo(before.heading!.y, 0);
  expect(after.heading?.x).toBeCloseTo(before.heading!.x, 0);
});
