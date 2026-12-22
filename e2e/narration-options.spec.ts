import { expect, test } from "@playwright/test";

/**
 * What a narrated stop includes (narration-options): the Narration group in
 * Settings, and a switch changing what the stop says.
 */
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

const prefs = (page: import("@playwright/test").Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("myrtle-prefs") ?? "{}"));

test("Settings has the Narration switches and they are remembered, 390", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/journey/settings#narration");
  const group = page.locator("#narration");
  for (const name of [
    "Follow along",
    "Captions",
    "Pictures described",
    "Asides",
  ])
    await expect(group.getByRole("switch", { name })).toBeChecked();
  await group.getByRole("switch", { name: "Pictures described" }).click();
  await group.getByRole("switch", { name: "Asides" }).click();
  expect(await prefs(page)).toMatchObject({
    pictureTalk: false,
    asides: false,
  });
  await page.reload();
  await expect(
    page.locator("#narration").getByRole("switch", {
      name: "Pictures described",
    }),
  ).not.toBeChecked();
});

test("with Pictures described off the picture never rises, 390", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.addInitScript(() => {
    localStorage.setItem(
      "myrtle-prefs",
      JSON.stringify({ pictureTalk: false }),
    );
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.includes("/audio/paths/")) this.playbackRate = 4;
      return play.call(this);
    };
  });
  await page.goto("/path/abrahams-call");
  await page.waitForTimeout(1500);
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  // long enough for the picture's part (about 40 s in, at 4x) to have passed
  await page.waitForTimeout(30_000);
  await expect(page.locator("[data-narrated-picture][data-shown]")).toHaveCount(
    0,
  );
});
