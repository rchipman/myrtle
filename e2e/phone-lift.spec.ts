import { expect, test } from "@playwright/test";
import { chooseMode } from "./choose-mode";

/**
 * On a phone a passport opens straight to its page and is set down from the
 * page it is on (stamp-animation-phone-offscreen; Rob, 2026-12-26: "our auto
 * animation should just open to the appropriate page and close from it on
 * phones"); a wide screen still flips through from the cover.
 */
type W = Window & { turns: string[]; stop?: boolean };

for (const [width, height, flips] of [
  [390, 844, false],
  [844, 390, false],
  [1280, 900, true],
] as const) {
  test(`the passport ${flips ? "flips open and shut" : "opens and closes without a flip"}, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await chooseMode(page, "explorer");
    await page.goto("/path");
    const small = page.locator('button[aria-label*=" passport: "]').first();
    await small.waitFor();
    // the server draws the button; a click before React has it does nothing
    await expect
      .poll(() =>
        small.evaluate((e) =>
          Object.keys(e).some((k) => k.startsWith("__reactProps")),
        ),
      )
      .toBe(true);
    // which leaves are turned, noted every frame while it is up
    await page.evaluate(() => {
      const w = window as unknown as W;
      w.turns = [];
      const note = () => {
        const d = document.querySelector('[role="dialog"][aria-modal]');
        if (d) {
          const now = [...d.querySelectorAll<HTMLElement>("[style]")]
            .filter((e) => /rotateY\(/.test(e.style.transform))
            .map((e) => (e.style.transform.includes("-180") ? 1 : 0))
            .join("");
          if (w.turns.at(-1) !== now) w.turns.push(now);
        }
        requestAnimationFrame(note);
      };
      note();
    });
    await small.click();
    const book = page.getByRole("dialog", { name: /passport$/ });
    await expect(book).toBeVisible();
    await page.waitForTimeout(1800);
    await page.keyboard.press("Escape");
    await expect(book).toHaveCount(0);
    const turns = await page.evaluate(() => (window as unknown as W).turns);
    expect(turns[0]).toMatch(/^[01]+$/);
    if (flips) expect(turns.length).toBeGreaterThan(1);
    else expect(turns).toHaveLength(1);
  });
}
