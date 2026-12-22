import { expect, test } from "@playwright/test";

/**
 * A full-screen skeleton's way out (path-stop-skeleton, Codex on 52f0d9c1):
 * it turns back to the page being left, and that page shows again at once,
 * even when the wait began with a scripted push (the welcome's Start The
 * Whole Story) that no link will clear.
 */
for (const width of [1280, 390]) {
  test(`turning back from a loading stop shows the page left, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    // next dev's corner badge; a production build has none
    await page.addStyleTag({
      content: "nextjs-portal { display: none !important; }",
    });
    const start = page.getByRole("button", { name: /Start The Whole Story/ });
    await expect(start).toBeVisible({ timeout: 30_000 });

    // hold the stop's page back, so its skeleton stays up
    let release = () => {};
    const held = new Promise<void>((r) => (release = r));
    await page.route("**/*", async (route) => {
      const h = route.request().headers();
      if (h["next-router-prefetch"]) return route.abort();
      if (h["rsc"] === "1") await held;
      await route.continue();
    });
    await start.click();
    const wait = page
      .getByRole("status")
      .filter({ hasText: "Loading the stop" });
    await expect(wait).toBeVisible();
    // the page left stays drawn under the skeleton (not display:none), so a
    // fast load never shows an empty screen, but out of reach
    const left = page.locator("main h1").first();
    await expect(left).toBeVisible();
    await expect(page.locator("main [inert]").first()).toBeAttached();

    await page.getByRole("link", { name: "Turn back" }).click();
    await expect(wait).toHaveCount(0);
    await expect(page).toHaveURL(/\/$/);
    // home is back on screen
    await expect(page.locator("main h1").first()).toBeVisible();
    release();
  });
}
