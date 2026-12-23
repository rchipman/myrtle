import { expect, test } from "@playwright/test";
import { chooseMode } from "./choose-mode";

/**
 * A part change never ends in a pause the reader didn't ask for
 * (narration-stalls-mid-stop). The hop from a narrator clip to a reading
 * (a whole-chapter file from another host, seeked to its verses) is the risky
 * one: a play() the browser interrupts (AbortError) is tried again; one it
 * refuses (NotAllowedError) holds on that part with "Tap to go on" in the
 * caption band, and Play starts the same reading, never the part after it.
 */
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

type W = Window & {
  __mode: "abort-once" | "refuse" | "none";
  __tries: number;
  __voice?: HTMLMediaElement;
};

for (const width of [390, 1280]) {
  test.describe(`${width}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await chooseMode(page, "scholar");
      await page.addInitScript(() => {
        const w = window as unknown as W;
        w.__mode = "none";
        w.__tries = 0;
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function () {
          if (this.src.includes("/audio/paths/")) w.__voice = this;
          // the narrator's own clips at speed, so the reading comes soon
          if (this.src.includes("/audio/paths/")) {
            this.playbackRate = 8;
            this.addEventListener("playing", () => (this.playbackRate = 8));
          }
          // the readings: another host's chapter files, or Myrtle's mirror of them
          const reading = /openbible\.com|archive\.org|\/readings\//.test(
            this.src,
          );
          if (reading) {
            w.__tries++;
            if (w.__mode === "refuse")
              return Promise.reject(new DOMException("no", "NotAllowedError"));
            if (w.__mode === "abort-once" && w.__tries === 1)
              return Promise.reject(new DOMException("cut", "AbortError"));
          }
          return play.call(this);
        };
      });
    });

    test("an interrupted reading is tried again, the stop plays on", async ({
      page,
    }) => {
      await page.addInitScript(
        () => ((window as unknown as W).__mode = "abort-once"),
      );
      await page.goto("/path/the-door-opens#read-1");
      await page.waitForTimeout(2500);
      await page.locator('[data-listen] button[aria-label="Play"]').click();
      // the reading is asked for twice, and the player is still playing
      await expect
        .poll(() => page.evaluate(() => (window as unknown as W).__tries), {
          timeout: 90_000,
        })
        .toBeGreaterThanOrEqual(2);
      await expect(
        page.locator('[data-listen] button[aria-label="Pause"]'),
      ).toBeVisible();
      await expect(
        page.getByText("Tap to go on").filter({ visible: true }),
      ).toHaveCount(0);
    });

    test("a refused reading holds on it with Tap to go on, and Play starts it", async ({
      page,
    }) => {
      await page.addInitScript(
        () => ((window as unknown as W).__mode = "refuse"),
      );
      await page.goto("/path/the-door-opens#read-1");
      await page.waitForTimeout(2500);
      await page.locator('[data-listen] button[aria-label="Play"]').click();
      await expect(
        page.getByText("Tap to go on").filter({ visible: true }).first(),
      ).toBeVisible({
        timeout: 90_000,
      });
      // paused, not skipped on
      await expect(
        page.locator('[data-listen] button[aria-label="Play"]'),
      ).toBeVisible();
      const tries = await page.evaluate(() => (window as unknown as W).__tries);
      await page.evaluate(() => ((window as unknown as W).__mode = "none"));
      await page.locator('[data-listen] button[aria-label="Play"]').click();
      // the same reading is asked for again, and the note goes
      await expect
        .poll(() => page.evaluate(() => (window as unknown as W).__tries))
        .toBeGreaterThan(tries);
      await expect(
        page.getByText("Tap to go on").filter({ visible: true }),
      ).toHaveCount(0);
    });
  });
}
