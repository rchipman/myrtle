import { expect, test } from "@playwright/test";
import { chooseMode } from "./choose-mode";

/**
 * While the narrator says the world around the story (its lead-in line and
 * the paragraph), the stop stays on the Where we are slide, which holds that
 * paragraph; it turns only for the reading's lead-in after
 * (narration-world-slide-skips).
 */
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

for (const width of [390, 1280]) {
  test(`the deck stays on the world's slide while it is read, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await chooseMode(page, "scholar");
    await page.addInitScript(() => {
      const seen: Array<[file: string, card: string]> = [];
      (window as unknown as { __seen: typeof seen }).__seen = seen;
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        this.playbackRate = 3;
        this.addEventListener("playing", () => (this.playbackRate = 3));
        const file = this.src.split("/").pop()!.split("?")[0];
        if (/aside-world|--world\./.test(file)) {
          this.addEventListener("ended", () =>
            seen.push([`${file} ended`, ""]),
          );
          const t = setInterval(() => {
            if (this.ended || this.paused) return clearInterval(t);
            const track = document.querySelector<HTMLElement>(
              "#where .idea-deck-track",
            );
            // the card nearest the track's scroll position
            const at = track
              ? [...track.children].findIndex(
                  (c) =>
                    Math.abs((c as HTMLElement).offsetLeft - track.scrollLeft) <
                    4,
                )
              : -1;
            const card = `card ${at + 1}`;
            seen.push([file, card]);
          }, 100);
        }
        return play.call(this);
      };
    });
    await page.goto("/path/flood-and-tower");
    await page.waitForTimeout(1500);
    await page.locator('[data-listen] button[aria-label="Play"]').click();
    const seen = () =>
      page.evaluate(
        () => (window as unknown as { __seen: Array<[string, string]> }).__seen,
      );
    // the lead-in and the paragraph both played through
    await expect
      .poll(
        async () =>
          (await seen()).some(([f]) => f.endsWith("--world.mp3 ended")),
        {
          timeout: 60_000,
        },
      )
      .toBe(true);
    const all = await seen();
    expect(all.some(([f]) => f.includes("aside-world"))).toBe(true);
    // sampled all through the paragraph, not just its start
    expect(
      all.filter(([f, c]) => f.includes("--world.") && c).length,
    ).toBeGreaterThan(20);
    // never a card but the first while either is said
    expect(all.filter(([, card]) => card && card !== "card 1")).toEqual([]);
  });
}
