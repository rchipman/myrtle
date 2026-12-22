import { expect, test } from "@playwright/test";

/**
 * A slide's picture while it is described (slide-art-fullscreen): it fills
 * the screen with the narrator's caption over it, and slides away when the
 * part ends. Escape skips on; Pause holds it up.
 */
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

const fast = (rate: number) => {
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (this.src.includes("/audio/paths/")) this.playbackRate = rate;
    return play.call(this);
  };
};

test("a described picture fills the screen, then slides away, 390", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.addInitScript(fast, 2);
  await page.goto("/path/abrahams-call");
  await page.waitForTimeout(1500);
  const art = page.locator("[data-narrated-picture]");
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  await expect(art).toHaveAttribute("data-shown", "", { timeout: 90_000 });
  const box = await art.boundingBox();
  expect(box?.width).toBe(390);
  expect(box?.height).toBe(900);
  // a modal while up, so the deck behind takes no keys, and focus is in it
  await expect(art).toHaveAttribute("aria-modal", "true");
  await expect(art).toBeFocused();
  // the caption is over its foot, with a word lit
  await expect(art.locator(".narr-band[data-shown]")).toBeVisible();
  // Pause holds it up
  await art.getByRole("button", { name: "Pause the narration" }).click();
  await page.waitForTimeout(1500);
  await expect(art).toHaveAttribute("data-shown", "");
  // Escape closes it and the narrator goes on
  await page.keyboard.press("Escape");
  await expect(art).not.toHaveAttribute("data-shown", "");
});

test("the picture goes when its part ends, 1280", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(fast, 4);
  await page.goto("/path/abrahams-call");
  await page.waitForTimeout(1500);
  const art = page.locator("[data-narrated-picture]");
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  await expect(art).toHaveAttribute("data-shown", "", { timeout: 90_000 });
  await expect(art).not.toHaveAttribute("data-shown", "", { timeout: 60_000 });
});
