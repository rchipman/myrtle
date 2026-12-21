import { expect, test, type Page } from "@playwright/test";

/**
 * Pause all, then the board (pause-all-board-resume): after Pause all on a
 * narrated stop, the Path board stays silent and the corner widget shows
 * Play; pressing it plays the board's beds. Both ways back: the board the
 * reader came from (kept by Next, hidden, shown again) and a board opened
 * for the first time after the stop.
 */
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

/** Every audio element that was ever played, and whether it plays now. */
async function track(page: Page) {
  await page.addInitScript(() => {
    const all = new Set<HTMLMediaElement>();
    (window as unknown as { __audios: Set<HTMLMediaElement> }).__audios = all;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      all.add(this);
      return play.call(this);
    };
  });
}

/** The beds playing now (music and scene clips). */
const bedsPlaying = (page: Page) =>
  page.evaluate(() =>
    [...(window as unknown as { __audios: Set<HTMLMediaElement> }).__audios]
      .filter((a) => !a.paused && a.src.includes("/beds/"))
      .map((a) => a.src),
  );

for (const width of [1280, 390]) {
  // back: to the board it came from, silent or playing; fresh: a new board
  for (const way of ["back", "playing", "fresh"] as const) {
    test(`board after Pause all, ${way}, ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await track(page);
      if (way !== "fresh") {
        await page.goto("/path");
        if (way === "playing") {
          // a move along the road starts the board's beds
          await page.getByRole("button", { name: "Next stop" }).click();
          await expect.poll(() => bedsPlaying(page)).not.toEqual([]);
          // stop 2 is locked: back to stop 1, playing on
          await page.getByRole("button", { name: "Previous stop" }).click();
        }
        await page.getByRole("link", { name: /Walk the path/ }).click();
        await page.waitForURL(/\/path\/in-the-beginning/);
      } else {
        await page.goto("/path/in-the-beginning");
      }
      // narrate, then Pause all from the sound menu
      await page.locator('[data-listen] button[aria-label="Play"]').click();
      await expect.poll(() => bedsPlaying(page)).not.toEqual([]);
      await page.locator('button[popovertarget="stop-sound"]').click();
      await page.getByRole("button", { name: "Pause all" }).click();
      await expect.poll(() => bedsPlaying(page)).toEqual([]);
      await page.keyboard.press("Escape");

      await page.locator('a[href="/path"]').first().click();
      await page.waitForURL(/\/path$/);
      // silent, the corner widget offering Play
      const pill = page.locator("[data-sound-pill]");
      const play = pill.getByRole("button", { name: "Play the sound" });
      await expect(play).toBeVisible();
      await page.waitForTimeout(1500);
      expect(await bedsPlaying(page)).toEqual([]);
      // a move along the road leaves the hold alone
      await page.getByRole("button", { name: "Next stop" }).click();
      await page.waitForTimeout(1500);
      expect(await bedsPlaying(page)).toEqual([]);
      await expect(play).toBeVisible();

      await play.click();
      await expect.poll(() => bedsPlaying(page)).not.toEqual([]);
      await expect(
        pill.getByRole("button", { name: "Pause the sound" }),
      ).toBeVisible();
    });
  }
}
