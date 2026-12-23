import { expect, test } from "@playwright/test";
import { chooseMode } from "./choose-mode";

/**
 * The reader leads, the narration follows (narration-follows-slide-skip):
 * while the narrator reads an idea across its cards, Next card turns to the
 * second card and the voice jumps to that card's own words; Back returns it
 * to the first card's. The deck never turns back to the card the voice was on.
 */
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

for (const width of [390, 1280]) {
  test(`the voice follows a reader's move to another card, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await chooseMode(page, "scholar");
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (this.src.includes("/audio/paths/"))
          (window as unknown as { __voice: HTMLMediaElement }).__voice = this;
        return play.call(this);
      };
    });
    await page.goto("/path/flood-and-tower#read-1");
    await page.waitForTimeout(2500);
    const where = () =>
      page.evaluate(() => {
        const v = (window as unknown as { __voice: HTMLMediaElement }).__voice;
        const track = document.querySelector<HTMLElement>(
          "#read-1 .idea-deck-track",
        )!;
        const at = [...track.children].findIndex(
          (c) => Math.abs((c as HTMLElement).offsetLeft - track.scrollLeft) < 4,
        );
        return { s: v.currentTime, src: v.src, card: at, paused: v.paused };
      });
    await page.locator('[data-listen] button[aria-label="Play"]').click();
    await expect
      .poll(async () => (await where()).s, { timeout: 30_000 })
      .toBeGreaterThan(1);
    const first = await where();
    expect(first.card).toBe(0);
    await page
      .getByRole("button", { name: /^Next card/ })
      .last()
      .click();
    await page.waitForTimeout(800);
    const next = await where();
    // the second card's own words: the same clip, well on from where it was
    expect(next.card).toBe(1);
    expect(next.src).toBe(first.src);
    expect(next.paused).toBe(false);
    expect(next.s).toBeGreaterThan(first.s + 2);
    // the deck stays where the reader put it while the voice reads on
    await page.waitForTimeout(800);
    const held = await where();
    expect(held.card).toBe(1);
    expect(held.s).toBeGreaterThan(next.s);
    // and Back takes the voice to the card before, from its own words
    const before = await where();
    // (the dev server's indicator sits over Back at 390: dispatch the click)
    await page
      .getByRole("button", { name: "Back", exact: true })
      .dispatchEvent("click");
    await page.waitForTimeout(800);
    const back = await where();
    expect(back.card).toBe(before.card - 1);
    expect(back.src).toBe(first.src);
    expect(back.s).toBeLessThan(before.s);
  });
}

test("paused, a skip is not played until Play, which starts on the card shown", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await chooseMode(page, "scholar");
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.includes("/audio/paths/"))
        (window as unknown as { __voice: HTMLMediaElement }).__voice = this;
      return play.call(this);
    };
  });
  await page.goto("/path/flood-and-tower#read-1");
  await page.waitForTimeout(2500);
  const time = () =>
    page.evaluate(
      () =>
        (window as unknown as { __voice: HTMLMediaElement }).__voice
          .currentTime,
    );
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  await expect.poll(time, { timeout: 30_000 }).toBeGreaterThan(1);
  await page.locator('[data-listen] button[aria-label="Pause"]').click();
  await page
    .getByRole("button", { name: /^Next card/ })
    .last()
    .click();
  await page.waitForTimeout(800);
  // still paused, where it stopped
  expect(await time()).toBeLessThan(10);
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  // Play starts on the second card's own words
  await expect.poll(time, { timeout: 5_000 }).toBeGreaterThan(20);
});

test("Back into an idea left on its last card takes the voice to that card's words", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await chooseMode(page, "scholar");
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.includes("/audio/paths/"))
        (window as unknown as { __voice: HTMLMediaElement }).__voice = this;
      return play.call(this);
    };
  });
  await page.goto("/path/flood-and-tower#read-1");
  await page.waitForTimeout(2500);
  const voice = () =>
    page.evaluate(() => {
      const v = (window as unknown as { __voice: HTMLMediaElement }).__voice;
      return { s: v.currentTime, src: v.src.split("/").pop()!.split("?")[0] };
    });
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  await expect
    .poll(async () => (await voice()).s, { timeout: 30_000 })
    .toBeGreaterThan(1);
  // the reader reads on to the last card, then past it to the questions
  for (let i = 0; i < 3; i++) {
    await page
      .getByRole("button", { name: /^Next card/ })
      .last()
      .click();
    await page.waitForTimeout(300);
  }
  await page.getByRole("button", { name: /^Continue/ }).click();
  await expect(page.getByText("Earn the card").first()).toBeVisible();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  // the idea's last card (its reading) is showing again: the voice is on
  // that slide's own first line, not the idea's clip
  await expect
    .poll(async () => (await voice()).src, { timeout: 5_000 })
    .toContain("lead-in-gen-9-13-15");
});
