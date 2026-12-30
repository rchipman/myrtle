import { expect, test, type Page } from "@playwright/test";

/**
 * A Path stop's parts in the order they are told (path-slides-follow-
 * narration, mock B): the list down the card's left from 1024 that folds to
 * a rail and opens again, the bottom sheet below 1024, and a narrated stop
 * that turns forward only with every verse heard on screen, lit as read.
 */
const STOP = "/path/flood-and-tower";

const slide = async (page: Page) => {
  const t = await page
    .locator(".focus-card-head [aria-live]")
    .first()
    .textContent();
  const m = /Slide (\d+) of (\d+)/.exec(t ?? "");
  return m ? [Number(m[1]), Number(m[2])] : [0, 0];
};

test("the parts list folds to a rail and opens again, 1280", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(STOP);
  const list = page.locator("[data-stop-list]");
  await expect(list.getByText("In the order it is told")).toBeVisible();
  // one line per reading, in the order read; a tap goes to its slide
  await list.getByRole("button", { name: "Genesis 6:5–6" }).click();
  await expect.poll(async () => (await slide(page))[0]).toBe(2);
  await expect(page.locator('[data-said="lead:Gen 6:5-6"]')).toBeVisible();
  await expect(page.locator('[data-said="verse:Gen 6:5-6"]')).toBeVisible();

  await list.getByRole("button", { name: "Fold the parts list away" }).click();
  await expect(list.getByText("In the order it is told")).toBeHidden();
  const open = list.getByRole("button", { name: "Show the parts list" });
  await expect(open).toBeVisible();
  // kept for the visit
  await page.reload();
  await expect(open).toBeVisible();
  await open.click();
  await expect(list.getByText("In the order it is told")).toBeVisible();
});

for (const width of [390, 768]) {
  test(`the parts list opens as a sheet, ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(STOP);
    await expect(page.locator("[data-stop-list]")).toBeHidden();
    await page.getByRole("button", { name: "Parts of this step" }).click();
    const sheet = page.getByRole("dialog", { name: "In the order it is told" });
    await expect(sheet).toBeVisible();
    await sheet.getByRole("button", { name: "Genesis 9:13–15" }).click();
    await expect(sheet).toBeHidden();
    // Where's two slides, Read 1's three paragraphs, then the reading
    await expect.poll(async () => (await slide(page))[0]).toBe(6);
  });
}

for (const width of [1280, 390]) {
  test(`a narrated stop turns forward only, every verse lit, ${width}`, async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height: 900 });
    // the voice three times as fast: the follow along keeps its clock
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        this.playbackRate = 3;
        return play.call(this);
      };
    });
    await page.goto(STOP);
    await page.locator('[data-listen] button[aria-label="Play"]').click();
    let last = 1;
    let litVerses = 0;
    let litLead = 0;
    const end = Date.now() + 150_000;
    // through Where we are and into Read 1's reading
    while (Date.now() < end && last < 6) {
      const [n] = await slide(page);
      expect(n, "the deck never turns back").toBeGreaterThanOrEqual(last);
      last = n;
      // a verse being read is on screen, its words lit
      const v = page.locator('[data-said^="verse:"] [data-v][data-now]');
      if (await v.count()) {
        await expect(v.first()).toBeInViewport();
        litVerses++;
      }
      if (await page.locator('[data-said^="lead:"][data-now]').count())
        litLead++;
      await page.waitForTimeout(400);
    }
    expect(last).toBeGreaterThanOrEqual(6);
    expect(litLead).toBeGreaterThan(0);
    expect(litVerses).toBeGreaterThan(0);
  });
}

test("a part picked while the narrator reads moves the voice there, 1280", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(STOP);
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  await page.waitForTimeout(2000);
  // the narrator is reading: the pick is one the voice must follow
  const pause = page.locator('[data-listen] button[aria-label="Pause"]');
  await expect(pause).toBeVisible();
  await page
    .locator("[data-stop-list]")
    .getByRole("button", { name: "Genesis 9:13–15" })
    .click();
  await expect.poll(async () => (await slide(page))[0]).toBe(6);
  // the voice reads that slide's lead-in, not Read 1's paragraphs
  await expect(
    page.locator('[data-said="lead:Gen 9:13-15"][data-now]'),
  ).toBeVisible({ timeout: 10_000 });
  await expect(pause).toBeVisible();
  expect(await slide(page)).toEqual([6, expect.any(Number)]);
});

test("with Follow along off, a part picked mid-narration still shows that slide, 1280", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() =>
    localStorage.setItem(
      "myrtle-prefs",
      JSON.stringify({ followAlong: false }),
    ),
  );
  await page.goto(STOP);
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  await page.waitForTimeout(2000);
  // the narrator is reading: the pick is one the voice must follow
  const pause = page.locator('[data-listen] button[aria-label="Pause"]');
  await expect(pause).toBeVisible();
  await page
    .locator("[data-stop-list]")
    .getByRole("button", { name: "Genesis 9:13–15" })
    .click();
  await expect.poll(async () => (await slide(page))[0]).toBe(6);
  // the deck stays there, not taken back by the voice's clock
  await page.waitForTimeout(3000);
  await expect(pause).toBeVisible();
  expect((await slide(page))[0]).toBeGreaterThanOrEqual(6);
});

// A stop's top bar names each step once (path-phone-topbar-name, mock B): on
// a phone the Path's name over the step and its slide, neither cut; wider,
// the breadcrumb and the count on the right.
for (const [stop, path] of [
  ["a-basket-and-a-well", "Moses: the man who said, send someone else"],
  ["flood-and-tower", "The Whole Story"],
]) {
  for (const width of [320, 390, 1280]) {
    test(`the top bar names the step once, ${stop}, ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`/path/${stop}`);
      const head = page.locator(".focus-card-head");
      const step = head.locator("[data-bar-step]");
      const count = head.locator("[data-bar-count]");
      await expect(step).toContainText("Where we are");
      const parts = head.getByRole("navigation", {
        name: "Parts of this step",
      });
      const buttons = parts.getByRole("button");
      // the bar grows to a button a slide once the deck is up
      await expect.poll(() => buttons.count()).toBeGreaterThan(6);
      const phone = width < 640;
      await expect(count).toBeVisible({ visible: phone });
      await expect(head.locator("[data-bar-path]")).toBeVisible({
        visible: phone,
      });
      for (let i = 0; i < (await buttons.count()); i++) {
        await buttons.nth(i).click({ force: true });
        await page.waitForTimeout(100);
        const seen = await head.evaluate((el) => {
          const row = el.firstElementChild as HTMLElement;
          const cut = [
            ...el.querySelectorAll<HTMLElement>(
              "[data-bar-step], [data-bar-step] *",
            ),
          ].some((x) => x.clientWidth > 0 && x.scrollWidth > x.clientWidth + 1);
          return { text: row.innerText.replace(/\s+/g, " "), cut };
        });
        expect(seen.cut, seen.text).toBe(false);
        const said = await step.locator(":scope > span").first().innerText();
        expect(seen.text.split(said).length - 1, seen.text).toBe(1);
        if (i === 0) expect(seen.text).toContain(path);
        // under 375 the total goes, so the step stays whole
        if (phone)
          expect((await count.innerText()).trim()).toMatch(
            width < 375 ? /^· \d+$/ : /^· \d+ of \d+$/,
          );
      }
    });
  }
}
