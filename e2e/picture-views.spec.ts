import { expect, test } from "@playwright/test";

/**
 * narration-picture-both-views: a topic path's opening is described in the
 * view the reader sees, its sketch with AI art on and its painting with it
 * off (src/lib/content/picture-views.test.ts checks every stop's script;
 * this plays one stop each way, at 1280 and 390).
 */
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

const STOP = "a-child-is-promised";
const SKETCH = `${STOP}--art-paths-sketch-${STOP}.mp3`;
const PAINTING = `${STOP}--art-paths-${STOP}.mp3`;

const record = () => {
  const w = window as unknown as { __played: string[] };
  w.__played = [];
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (this.src.includes("/audio/paths/")) {
      w.__played.push(this.src);
      this.playbackRate = 4;
    }
    return play.call(this);
  };
};

for (const [width, height] of [
  [1280, 800],
  [390, 900],
] as const)
  for (const ai of [true, false])
    test(`the opening's picture as shown, AI art ${ai ? "on" : "off"}, ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.addInitScript((on) => {
        localStorage.setItem(
          "myrtle-prefs",
          JSON.stringify({ aiArt: on, narrationOptionsSeen: 1 }),
        );
      }, ai);
      await page.addInitScript(record);
      await page.goto(`/path/${STOP}`);
      await page.waitForLoadState("networkidle");
      await page.locator('[data-listen] button[aria-label="Play"]').click();
      const heard = ai ? SKETCH : PAINTING;
      const not = ai ? PAINTING : SKETCH;
      await expect
        .poll(
          () =>
            page.evaluate(() =>
              (window as unknown as { __played: string[] }).__played.join(" "),
            ),
          { timeout: 120_000 },
        )
        .toContain(heard);
      const played = await page.evaluate(
        () => (window as unknown as { __played: string[] }).__played,
      );
      expect(played.some((s) => s.includes(not))).toBe(false);
      expect(played.some((s) => s.includes("--picture.mp3"))).toBe(false);
      // the picture described is the one on screen
      await expect(page.locator("[data-narrated-picture] img")).toHaveAttribute(
        "src",
        new RegExp(ai ? `sketch(%2F|/)${STOP}` : `paths(%2F|/)${STOP}\\.webp`),
      );
    });
