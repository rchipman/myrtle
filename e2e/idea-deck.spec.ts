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

/** The room over and under a page's words and picture, and how far it scrolls. */
const room = (page: Page) =>
  page.locator(".idea-page").evaluate(async (el) => {
    // it slides in: measured once it has stopped
    await Promise.all(el.getAnimations().map((a) => a.finished));
    const scroller = el.parentElement!.closest(".overflow-y-auto")!;
    const box = scroller.getBoundingClientRect();
    const [words, picture] = [".idea-opening-words", "figure"].map((s) =>
      el.querySelector(s)!.getBoundingClientRect(),
    );
    return {
      above: Math.min(words.top, picture.top) - box.top,
      below: box.bottom - Math.max(words.bottom, picture.bottom),
      scrolls: scroller.scrollHeight - scroller.clientHeight,
      at: scroller.scrollTop,
      level: Math.abs(words.top - picture.top),
    };
  });

// idea-picture-page-centered; Rob: "this page inst vertically centered, but
// the others without images are"
for (const width of [390, 1280]) {
  test(`a page with a picture sits in the middle, a long one at the top, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await chooseMode(page, "explorer");
    await page.goto(`${DECK}#page-1`);
    // an h3 is a page's own title; the opening, shown first, has an h1
    await expect(page.locator(".idea-page h3")).toBeVisible();
    await expect(page.locator(".idea-page figure")).toBeVisible();
    const short = await room(page);
    expect(short.scrolls).toBe(0);
    expect(short.above).toBeGreaterThan(50);
    // the card's own foot padding is up to 32px deeper than its head's
    expect(Math.abs(short.below - short.above)).toBeLessThanOrEqual(33);
    if (width === 1280) expect(short.level).toBeLessThan(8);

    // the same kind of page in a card too short for it
    await page.setViewportSize({ width, height: 420 });
    await page.goto("/read/1-kings/open/kings-after-the-split#page-4");
    await expect(page.locator(".idea-page h3")).toBeVisible();
    await expect(page.locator(".idea-page figure")).toBeVisible();
    const long = await room(page);
    expect(long.scrolls).toBeGreaterThan(20);
    expect(long.at).toBe(0);
    expect(long.above).toBeGreaterThanOrEqual(0);
    expect(long.above).toBeLessThan(24);
  });
}
