import { expect, test } from "@playwright/test";
import { chooseMode } from "./choose-mode";

/**
 * Go further is its own part of a Path stop, after the quiz, open to every
 * reader (go-further-for-everyone). Ruth's first idea ("Wherever you go")
 * answers are A, C, B.
 */
async function answer(page: import("@playwright/test").Page, picks: number[]) {
  for (const pick of picks) {
    await page
      .locator("#check-1 button:visible")
      .filter({ hasText: /^[ABC][A-Z]/ })
      .nth(pick)
      .click();
    await page
      .getByRole("button", { name: /^(Next question|See how you did)/ })
      .click();
  }
}

for (const width of [390, 1280]) {
  test(`a reader who has not earned the card is let into Go further, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await chooseMode(page, "scholar");
    await page.goto("/path/ruth-chooses#check-1");
    await answer(page, [2, 0, 2]); // all wrong
    await expect(page.getByText(/right\. Get every one right/)).toBeVisible();
    await page.getByRole("button", { name: /^Continue/ }).click();
    await expect(
      page.getByRole("heading", { name: "Go further" }),
    ).toBeVisible();
  });
}

test("the parts list has Go further after the quiz, for a reader who skips it, 1280", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/path/ruth-chooses#read-1");
  await page.waitForTimeout(1500); // hydrated
  const list = page
    .locator("ol:visible")
    .filter({ hasText: "Check 1" })
    .first();
  await expect(list.getByText("Go further 1", { exact: false })).toBeVisible();
  await list.getByRole("button", { name: "More to know" }).first().click();
  await expect(page.getByRole("heading", { name: "Go further" })).toBeVisible();
});
