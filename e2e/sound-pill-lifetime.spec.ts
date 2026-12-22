import { expect, test, type Page } from "@playwright/test";

/**
 * The corner sound pill's lifetime (sound-widget-lifetime; the rule is
 * src/lib/sound/pill-life.ts): it shows once sound plays, slides away after
 * two minutes paused and comes back when sound plays again; its close
 * button stops the sound and puts it away at once. The Path board's beds
 * start it: a move along the road plays them.
 */
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

async function track(page: Page) {
  await page.addInitScript(() => {
    const all = new Set<HTMLMediaElement>();
    (window as unknown as { __audios: Set<HTMLMediaElement> }).__audios = all;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      all.add(this);
      return play.call(this);
    };
  });
}

const bedsPlaying = (page: Page) =>
  page.evaluate(() =>
    [...(window as unknown as { __audios: Set<HTMLMediaElement> }).__audios]
      .filter((a) => !a.paused && a.src.includes("/beds/"))
      .map((a) => a.src),
  );

/** On the board, its beds playing and the pill showing. */
async function boardPlaying(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await track(page);
  await page.clock.install();
  await page.goto("/path");
  // next dev's corner badge sits over the pill's close X at the left end;
  // a production build has no badge
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
  await page.getByRole("button", { name: "Next stop" }).click();
  await expect.poll(() => bedsPlaying(page)).not.toEqual([]);
  const pill = page.locator("[data-sound-pill]");
  await expect(
    pill.getByRole("button", { name: "Pause the sound" }),
  ).toBeVisible();
  return pill;
}

for (const width of [1280, 390]) {
  test(`paused two minutes, the pill slides away; play brings it back, ${width}`, async ({
    page,
  }) => {
    const pill = await boardPlaying(page, width);
    await pill.getByRole("button", { name: "Pause the sound" }).click();
    await expect.poll(() => bedsPlaying(page)).toEqual([]);
    await page.clock.fastForward("01:50");
    await expect(pill).toHaveCount(1);
    await page.clock.fastForward("00:15");
    await expect(page.locator("[data-sound-pill]")).toHaveCount(0);
    // the Continue pill and the footer drop back with it (globals.css)
    // and a move along the road plays the board again
    await page.getByRole("button", { name: "Next stop" }).click();
    await expect.poll(() => bedsPlaying(page)).not.toEqual([]);
    await expect(page.locator("[data-sound-pill]")).toHaveCount(1);
  });

  test(`the close button stops the sound and puts the pill away, ${width}`, async ({
    page,
  }) => {
    const pill = await boardPlaying(page, width);
    await pill
      .getByRole("button", { name: "Stop the sound and close" })
      .click();
    await expect.poll(() => bedsPlaying(page)).toEqual([]);
    await expect(page.locator("[data-sound-pill]")).toHaveCount(0);
    // the board has no other control: a move along the road plays again
    await page.getByRole("button", { name: "Next stop" }).click();
    await expect.poll(() => bedsPlaying(page)).not.toEqual([]);
    await expect(page.locator("[data-sound-pill]")).toHaveCount(1);
  });
}
