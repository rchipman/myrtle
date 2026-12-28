import { expect, test } from "@playwright/test";

/**
 * The narrator's word light reaches a glossary word (word-light-glossary-
 * words, Rob: "The underlined glossary words are not being highlighted
 * during narration"): playing the Flood stop's first reading, 'Noah' in its
 * name chip is lit when it is said, and the chip is a word, not a system
 * button. Every word the light lands on is logged as it is measured.
 */
test("the word light lands on a name's chip, 390", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const w = window as unknown as { __lit: string[] };
    w.__lit = [];
    // the light is boxes (word-light-rounded): each time one is measured,
    // the word it sits on is logged
    const rects = Range.prototype.getClientRects;
    Range.prototype.getClientRects = function () {
      const el = this.startContainer.parentElement;
      if (el?.closest("[data-said]"))
        w.__lit.push(this.toString() + (el.closest("button") ? "@chip" : ""));
      return rects.call(this);
    };
  });
  await page.goto("/path/flood-and-tower");
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
  await page.getByRole("button", { name: /Part 2 of/ }).click();
  await page.getByRole("button", { name: /^Play/ }).first().click();
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          (window as unknown as { __lit: string[] }).__lit.includes(
            "Noah@chip",
          ),
        ),
      { timeout: 60_000 },
    )
    .toBe(true);
  const chip = page.locator("button.mention-chip:visible").first();
  await expect(chip).toHaveCSS("appearance", "none");
});

/**
 * The page curls the apostrophes its narration has straight
 * (design-review-rule-breaks, lib/curly): the first stop's Read 1 shows
 * "God\u2019s", and it is lit when "God's" is said.
 */
test("the word light lands on a word with a curly apostrophe", async ({
  page,
}) => {
  test.setTimeout(150_000);
  await page.addInitScript(() => {
    const w = window as unknown as { __lit: string[] };
    w.__lit = [];
    const rects = Range.prototype.getClientRects;
    Range.prototype.getClientRects = function () {
      const el = this.startContainer.parentElement;
      if (el?.closest("[data-said]")) w.__lit.push(this.toString());
      return rects.call(this);
    };
  });
  await page.goto("/path/in-the-beginning");
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
  await expect(page.locator('[data-said="opening"]')).not.toContainText("'");
  // from Read 1: on the first part a first visit waits after the options
  await page.getByRole("button", { name: /Part 2 of/ }).click();
  await page.getByRole("button", { name: /^Play/ }).first().click();
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          (window as unknown as { __lit: string[] }).__lit.includes(
            "God\u2019s",
          ),
        ),
      { timeout: 100_000 },
    )
    .toBe(true);
});
