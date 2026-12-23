import { expect, test } from "@playwright/test";
import { chooseMode } from "./choose-mode";

/**
 * A reader with no mode chosen is asked once, at the first checkpoint, to be
 * a Scholar or an Explorer; an Explorer's stops leave the checkpoint parts
 * out (narration-quiz-invite).
 */
const STOP = "/path/in-the-beginning";
const parts = (page: import("@playwright/test").Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("[data-step]")].map((e) => e.id),
  );

test("no mode chosen: the first checkpoint offers the choice, once", async ({
  page,
}) => {
  await page.goto(`${STOP}#check-1`);
  await expect(page.locator("[data-mode-offer]:visible")).toBeVisible();
  // Continue waits for the choice, as it waits for an answer
  await expect(
    page.locator('[data-mode-offer][data-flow-wait="1"]:visible'),
  ).toHaveCount(1);
  await page.getByRole("button", { name: "Take the Scholar’s path" }).click();
  await expect(page.locator("[data-mode-offer]:visible")).toHaveCount(0);
  expect(await parts(page)).toContain("check-1");
  await page.reload();
  await expect(page.locator("[data-mode-offer]:visible")).toHaveCount(0);
});

test("choosing to explore drops the checkpoint parts", async ({ page }) => {
  await page.goto(`${STOP}#check-1`);
  await page.getByRole("button", { name: "Just explore" }).click();
  await expect
    .poll(async () => (await parts(page)).some((id) => id.startsWith("check-")))
    .toBe(false);
});

test("a Scholar keeps every checkpoint, and is not offered the choice", async ({
  page,
}) => {
  await chooseMode(page, "scholar");
  await page.goto(`${STOP}#check-1`);
  await expect(page.locator("[data-mode-offer]:visible")).toHaveCount(0);
  expect(await parts(page)).toContain("check-1");
});

/** The narrator says the offer at the first checkpoint, to a reader who has
 * chosen no mode (narration-quiz-invite-voice), and not to a Scholar. */
async function playedAtCheck(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __played: string[] };
    w.__played = [];
    HTMLMediaElement.prototype.play = new Proxy(
      HTMLMediaElement.prototype.play,
      {
        apply(target, el: HTMLMediaElement, args) {
          w.__played.push(el.currentSrc || el.src);
          return Reflect.apply(target, el, args);
        },
      },
    );
  });
  await page.goto(`${STOP}#check-1`);
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  await page.waitForTimeout(2500);
  return page.evaluate(
    () => (window as unknown as { __played: string[] }).__played,
  );
}

test("the narrator says the offer to a reader with no mode", async ({
  page,
}) => {
  const played = await playedAtCheck(page);
  expect(played.some((s) => s.includes("in-the-beginning--modeoffer"))).toBe(
    true,
  );
});

test("a Scholar is not told the offer", async ({ page }) => {
  await chooseMode(page, "scholar");
  const played = await playedAtCheck(page);
  expect(played.some((s) => s.includes("modeoffer"))).toBe(false);
});

for (const choice of ["Take the Scholar’s path", "Just explore"]) {
  test(`choosing "${choice}" while the offer is said stops it`, async ({
    page,
  }) => {
    // the media elements the narrator makes, kept to see which are playing
    await page.addInitScript(() => {
      const w = window as unknown as { __els: Set<HTMLMediaElement> };
      w.__els = new Set();
      HTMLMediaElement.prototype.play = new Proxy(
        HTMLMediaElement.prototype.play,
        {
          apply(target, el: HTMLMediaElement, args) {
            w.__els.add(el);
            return Reflect.apply(target, el, args);
          },
        },
      );
    });
    const offerPlaying = () =>
      page.evaluate(() =>
        [...(window as unknown as { __els: Set<HTMLMediaElement> }).__els].some(
          (a) => !a.paused && a.currentSrc.includes("modeoffer"),
        ),
      );
    await page.goto(`${STOP}#check-1`);
    await page.locator('[data-listen] button[aria-label="Play"]').click();
    await expect.poll(offerPlaying).toBe(true);
    await page.getByRole("button", { name: choice }).click();
    await expect.poll(offerPlaying).toBe(false);
  });
}
