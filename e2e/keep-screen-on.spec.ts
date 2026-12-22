import { expect, test } from "@playwright/test";

/**
 * The screen stays on while a stop plays (keep-screen-on): the page asks for
 * a screen wake lock on Play and lets it go on Pause.
 */
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

test("a playing stop holds a screen lock, released on pause, 390", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.addInitScript(() => {
    const w = window as unknown as { __locks: { held: number; asked: number } };
    w.__locks = { held: 0, asked: 0 };
    Object.defineProperty(navigator, "wakeLock", {
      configurable: true,
      value: {
        request: async () => {
          w.__locks.asked++;
          w.__locks.held++;
          return { release: async () => void w.__locks.held-- };
        },
      },
    });
  });
  await page.goto("/path/abrahams-call");
  await page.waitForTimeout(1500);
  const held = () =>
    page.evaluate(
      () => (window as unknown as { __locks: { held: number } }).__locks.held,
    );
  expect(await held()).toBe(0);
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  await expect.poll(held).toBe(1);
  await page.locator('[data-listen] button[aria-label="Pause"]').click();
  await expect.poll(held).toBe(0);
});

test("with the switch off no lock is taken, 390", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.addInitScript(() => {
    localStorage.setItem(
      "myrtle-prefs",
      JSON.stringify({ keepScreenOn: false }),
    );
    const w = window as unknown as { __asked: number };
    w.__asked = 0;
    Object.defineProperty(navigator, "wakeLock", {
      configurable: true,
      value: {
        request: async () => {
          w.__asked++;
          return { release: async () => {} };
        },
      },
    });
  });
  await page.goto("/path/abrahams-call");
  await page.waitForTimeout(1500);
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  await page.waitForTimeout(3000);
  expect(
    await page.evaluate(
      () => (window as unknown as { __asked: number }).__asked,
    ),
  ).toBe(0);
});
