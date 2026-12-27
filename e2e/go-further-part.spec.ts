import { expect, test } from "@playwright/test";
import { chooseMode } from "./choose-mode";

/**
 * Go further is its own part of a Path stop, after the quiz, open to every
 * reader (go-further-for-everyone). Ruth's first idea ("Wherever you go")
 * answers are A, C, B.
 */
async function answer(page: import("@playwright/test").Page, picks: number[]) {
  const choices = page
    .locator("#check-1 button:visible")
    .filter({ hasText: /^[ABC][A-Z]/ });
  for (const pick of picks) {
    // a miss first: a nudge, never the answer, and the way back to the idea
    await choices.nth((pick + 1) % 3).click();
    await expect(page.getByText("Not quite.").last()).toBeVisible();
    await expect(page.locator("#check-1 [data-why]:visible")).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Back to the idea" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Try again" }).click();
    await choices.nth(pick).click();
    // the celebration is the next step's: no toast over the way there
    await page.waitForTimeout(300);
    await expect(page.getByText("Card collected")).toHaveCount(0);
    await page
      .getByRole("button", { name: /^(Next question|See how you did)/ })
      .click();
  }
}

for (const width of [390, 1280]) {
  test(`a reader who misses first still earns the card and Go further, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await chooseMode(page, "scholar");
    await page.goto("/path/ruth-chooses#check-1");
    await answer(page, [0, 2, 1]);
    await page
      .getByRole("button", { name: /^Close$/ })
      .last()
      .click();
    await expect(page.getByText("Every one right: 3 of 3.")).toBeVisible();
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
