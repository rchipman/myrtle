import { expect, test, type Page } from "@playwright/test";
import { chooseMode } from "./choose-mode";

/**
 * A narrator left while it plays stays quiet when the reader comes back
 * (release-2-review-code, M1). Next keeps a page it leaves mounted but
 * hidden and runs its effects again when it shows: a stop or a dive left
 * mid-clip used to start speaking again by itself after Back, with no tap.
 */
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

type Log = string[];

/** Every narrator clip that starts playing, by file name. */
async function listen(page: Page) {
  await page.addInitScript(() => {
    const log: string[] = [];
    (window as unknown as { __plays: string[] }).__plays = log;
    const seen = new WeakSet<HTMLMediaElement>();
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (!seen.has(this)) {
        seen.add(this);
        this.addEventListener("playing", () => {
          if (/\/audio\/(paths|dives)\//.test(this.src))
            log.push(this.src.split("/").pop()!);
        });
      }
      return play.call(this);
    };
  });
  return () =>
    page.evaluate(() => (window as unknown as { __plays: Log }).__plays.length);
}

/** Whether any narrator element is sounding now. */
const sounding = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("audio")].some(
      (a) => !a.paused && /\/audio\/(paths|dives)\//.test(a.src),
    ),
  );

async function narratorStarted(page: Page, plays: () => Promise<number>) {
  await expect.poll(plays, { timeout: 20_000 }).toBeGreaterThan(0);
}

test("a stop left mid-clip stays quiet after Back", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await chooseMode(page, "scholar");
  const plays = await listen(page);
  await page.goto("/path/in-the-beginning");
  await page.waitForTimeout(1500);
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  await narratorStarted(page, plays);
  // the board, by the page's own link: Next keeps the stop, hidden
  await page.getByRole("link", { name: /^Leave this step/ }).click();
  await expect(page).toHaveURL(/\/path$/);
  await page.waitForTimeout(1000);
  const before = await plays();
  await page.goBack();
  await expect(page).toHaveURL(/\/path\/in-the-beginning/);
  await page.waitForTimeout(3000);
  expect(await plays()).toBe(before);
  expect(await sounding(page)).toBe(false);
  // and Play still plays
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  await expect.poll(plays, { timeout: 20_000 }).toBeGreaterThan(before);
});

test("a dive left mid-clip stays quiet after Back", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const plays = await listen(page);
  await page.goto("/deep-dives/moses");
  const sitting = page.locator('a[href^="/deep-dives/moses/"]').first();
  const href = (await sitting.getAttribute("href"))!;
  await sitting.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await page.waitForTimeout(1500);
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  await narratorStarted(page, plays);
  await page.goBack();
  await expect(page).toHaveURL(/\/deep-dives\/moses$/);
  await page.waitForTimeout(1000);
  const before = await plays();
  await page.goForward();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await page.waitForTimeout(3000);
  expect(await plays()).toBe(before);
  expect(await sounding(page)).toBe(false);
});

test("a stop that went on by itself does not go on again after Back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await chooseMode(page, "scholar");
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (/\/audio\/paths\//.test(this.src)) this.playbackRate = 16;
      return play.call(this);
    };
  });
  // Reflect waits for Play, then the stop's last words, then the next stop
  await page.goto("/path/in-the-beginning#reflect");
  await page.waitForTimeout(1500);
  const playButton = page.locator('[data-listen] button[aria-label="Play"]');
  await playButton.click();
  // Reflect's question is read, and the narrator waits for Play
  await expect(
    page.locator('[data-listen] button[aria-label="Pause"]'),
  ).toBeVisible();
  await playButton.click({ timeout: 60_000 });
  await expect(page).not.toHaveURL(/\/path\/in-the-beginning/, {
    timeout: 60_000,
  });
  const next = page.url();
  await page.goBack();
  await expect(page).toHaveURL(/\/path\/in-the-beginning/);
  await page.waitForTimeout(3000);
  expect(page.url()).not.toBe(next);
  await expect(page).toHaveURL(/\/path\/in-the-beginning/);
});

test("a stop that ends plays the next one by itself", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await chooseMode(page, "scholar");
  await page.addInitScript(() => {
    const heard: string[] = [];
    (window as unknown as { __heard: string[] }).__heard = heard;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (/\/audio\/paths\//.test(this.src)) this.playbackRate = 16;
      this.addEventListener("playing", () =>
        heard.push(this.src.split("/").pop()!),
      );
      return play.call(this);
    };
  });
  await page.goto("/path/in-the-beginning#reflect");
  await page.waitForTimeout(1500);
  const playButton = page.locator('[data-listen] button[aria-label="Play"]');
  await playButton.click();
  await expect(
    page.locator('[data-listen] button[aria-label="Pause"]'),
  ).toBeVisible();
  await playButton.click({ timeout: 60_000 });
  // the next stop opens and its narrator starts with no tap (in development
  // too, where React mounts each component twice)
  await expect(page).toHaveURL(/\/path\/flood-and-tower/, { timeout: 60_000 });
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          (window as unknown as { __heard: string[] }).__heard.some((f) =>
            f.startsWith("flood-and-tower--"),
          ),
        ),
      { timeout: 20_000 },
    )
    .toBe(true);
  // the narrator itself plays on, not only the first clip it started
  await expect(
    page.locator('[data-listen] button[aria-label="Pause"]'),
  ).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(
    page.locator('[data-listen] button[aria-label="Pause"]'),
  ).toBeVisible();
});
