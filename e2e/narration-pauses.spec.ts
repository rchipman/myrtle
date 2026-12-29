import { expect, test } from "@playwright/test";
import { chooseMode } from "./choose-mode";

/**
 * A narrated stop breathes (path-narration-pauses): between one clip and
 * the next the narrator waits a breath, not straight on. The clips run at
 * eight times speed here, so the breath is most of the time between them.
 * (The reflect stop that waits for Play is held in stop-narration.test.ts
 * until whole-story-one-script voices its words.)
 */
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

type Log = Array<[kind: "play" | "end", at: number, file: string]>;

test("a breath between the narrator's clips, 390", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await chooseMode(page, "scholar");
  await page.addInitScript(() => {
    // the first path stops once to offer what the narration includes
    // (narration-options); this reader has seen it
    localStorage.setItem(
      "myrtle-prefs",
      JSON.stringify({ narrationOptionsSeen: 1 }),
    );
    const log: Log = [];
    (window as unknown as { __log: Log }).__log = log;
    const play = HTMLMediaElement.prototype.play;
    const seen = new WeakSet<HTMLMediaElement>();
    HTMLMediaElement.prototype.play = function () {
      if (this.src.includes("/audio/paths/") && !seen.has(this)) {
        seen.add(this);
        const name = () => this.src.split("/").pop()!;
        this.addEventListener("ended", () =>
          log.push(["end", performance.now(), name()]),
        );
        this.addEventListener("playing", () => {
          this.playbackRate = 8;
          log.push(["play", performance.now(), name()]);
        });
      }
      if (this.src.includes("/audio/paths/")) this.playbackRate = 8;
      return play.call(this);
    };
  });
  await page.goto("/path/in-the-beginning");
  await page.waitForTimeout(1500);
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  const log = () =>
    page.evaluate(() => (window as unknown as { __log: Log }).__log);
  // the welcome ends and the arc's opening starts
  await expect
    .poll(async () => (await log()).some(([, , f]) => f.includes("arcintro")), {
      timeout: 20_000,
    })
    .toBe(true);
  const all = await log();
  const ended = all.find(([k, , f]) => k === "end" && f.includes("welcome"));
  const next = all.find(([k, , f]) => k === "play" && f.includes("arcintro"));
  expect(ended && next).toBeTruthy();
  const gap = next![1] - ended![1];
  expect(gap).toBeGreaterThanOrEqual(550);
  expect(gap).toBeLessThan(1200);
});

test("an Explorer is read on past the checkpoint, the stop leaving it out", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await chooseMode(page, "explorer");
  await page.addInitScript(() => {
    const heard: string[] = [];
    (window as unknown as { __heard: string[] }).__heard = heard;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      // every voice fast, the readings too
      this.playbackRate = 16;
      this.addEventListener("playing", () => {
        this.playbackRate = 16;
        heard.push(this.src.split("/").pop()!);
      });
      return play.call(this);
    };
  });
  await page.goto("/path/in-the-beginning#read-1");
  await page.waitForTimeout(1500);
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  // straight on to Go further, an Explorer having no Check 1 to wait at;
  // there the narrator waits for Play (path-narration-go-further-pause)
  await expect
    .poll(() => new URL(page.url()).hash, { timeout: 60_000 })
    .toBe("#further-1");
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as unknown as { __heard: string[] }).__heard.some((f) =>
          f.startsWith("invite.mp3"),
        ),
      ),
    )
    .toBe(true);
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  // and on to the second idea's clip
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          (window as unknown as { __heard: string[] }).__heard.some((f) =>
            f.includes("garden-and-the-choice"),
          ),
        ),
      { timeout: 90_000 },
    )
    .toBe(true);
  expect(new URL(page.url()).hash).toBe("#read-2");
});
