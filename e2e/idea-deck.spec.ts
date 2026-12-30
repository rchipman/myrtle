import { expect, test, type Page } from "@playwright/test";
import { chooseMode } from "./choose-mode";

/**
 * A key idea's deck tells the idea, shows its verses, then sends the reader
 * to the chapter and takes them back to the page they left (idea-deck-order;
 * Rob: "the idea in full and then a a reinforcement via verses with an
 * invitation to read the entire chapter(s)").
 */
const DECK = "/read/genesis/open/binding-of-isaac";
const invitation = (page: Page) =>
  page.getByRole("heading", { name: "Now read the whole chapter" });
const hash = (page: Page) => new URL(page.url()).hash;

for (const width of [390, 1280]) {
  test(`the verses come after the idea, then the chapter, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await chooseMode(page, "explorer");
    await page.goto(DECK);
    const next = page.getByRole("button", { name: /^(Start reading|Next)$/ });
    const verses = page.getByRole("heading", { name: "The verses" });
    // no page of the idea has a quote on it, and none goes without a title
    for (let i = 0; i < 12 && !(await verses.count()); i++) {
      await expect(page.locator(".focus-card blockquote")).toHaveCount(0);
      await expect(
        page.locator(".focus-card").getByRole("heading").first(),
      ).toHaveText(/\S/);
      const was = hash(page);
      await next.click();
      await expect.poll(() => hash(page)).not.toBe(was);
    }
    expect(hash(page)).toBe("#verses");
    // a verse opened in the reader leads back here too
    await page
      .getByRole("link", { name: /Go to Genesis/ })
      .first()
      .click();
    await page.waitForURL(/\/bible\/gen/);
    await page
      .getByRole("link", { name: "Back to The test on Mount Moriah" })
      .first()
      .click();
    await expect(verses).toBeVisible();
    await next.click();
    await expect(invitation(page)).toBeVisible();
    expect(hash(page)).toBe("#chapter");
  });

  test(`the chapter leads back to the page it was opened from, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await chooseMode(page, "explorer");
    // opened from the idea's own page, so its close goes there
    await page.goto("/read/genesis/binding-of-isaac");
    // clicked at once: the Path's note, arriving late, must not move the button
    await page.locator(`a[href="${DECK}"]`).first().click();
    await page.waitForURL(`**${DECK}`);
    await page.getByRole("button", { name: "Start reading" }).click();
    while (hash(page) !== "#chapter") {
      const was = hash(page);
      await page.getByRole("button", { name: "Next", exact: true }).click();
      await expect.poll(() => hash(page)).not.toBe(was);
    }
    const read = page.getByRole("link", { name: "Read Genesis 22" });

    // by the reader's bar
    await read.click();
    // from the chapter's top, not at the passage
    await page.waitForURL(/\/bible\/gen[a-z]*\/22$/);
    await page
      .getByRole("link", { name: "Back to The test on Mount Moriah" })
      .first()
      .click();
    await expect(invitation(page)).toBeVisible();
    expect(hash(page)).toBe("#chapter");

    // by the browser's Back
    await read.click();
    await page.waitForURL(/\/bible\/gen/);
    await page.goBack();
    await expect(invitation(page)).toBeVisible();

    await page.getByRole("link", { name: "Close the idea" }).click();
    await page.waitForURL(/\/read\/genesis\/binding-of-isaac/);
  });
}
