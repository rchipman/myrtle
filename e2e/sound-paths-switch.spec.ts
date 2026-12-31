import { expect, test, type Page } from "@playwright/test";

/**
 * "Let Paths choose the sound" (sound-widget-page-switch): on, the Path's own
 * beds take over; off, the reader's pick plays on along the board and into a
 * step, and with nothing picked both stay silent. The switch in the corner
 * widget and the one in a step's sound menu are the same one.
 */
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

/** Every audio element that was ever played, and whether it plays now. */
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

/** The beds playing now, by file, a fade's tail included. */
const beds = (page: Page) =>
  page.evaluate(() =>
    [...(window as unknown as { __audios: Set<HTMLMediaElement> }).__audios]
      .filter((a) => !a.paused && a.src.includes("/beds/"))
      .map((a) => a.src.split("/").pop()!)
      .sort(),
  );

/** Past the 2.5 second crossfade: what is left playing. */
async function settled(page: Page) {
  await page.waitForTimeout(3200);
  return beds(page);
}

const paths = (page: Page) =>
  page.getByRole("switch", { name: "Let Paths choose the sound" });

for (const width of [1280, 390]) {
  test(`the reader's pick plays on with the switch off, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await track(page);
    await page.goto("/path");
    await page.getByRole("button", { name: "Next step" }).click();
    await expect.poll(() => beds(page)).not.toEqual([]);

    // a pick, then the switch off
    await page.getByRole("button", { name: /levels and soundscapes/ }).click();
    const panel = page.locator("#sound-widget-panel");
    await expect(paths(page)).toHaveAttribute("aria-checked", "true");
    await panel.getByRole("button", { name: "Grief" }).click();
    await panel.getByRole("button", { name: "Rain", exact: true }).click();
    const pick = await settled(page);
    expect(pick).toHaveLength(2);
    await paths(page).click();
    expect(await settled(page)).toEqual(pick);
    await page.keyboard.press("Escape");

    // along the board, and into the step
    await page.getByRole("button", { name: "Previous step" }).click();
    expect(await settled(page)).toEqual(pick);
    await page.getByRole("link", { name: /Walk the path/ }).click();
    await page.waitForURL(/\/path\/in-the-beginning/);
    await page.getByRole("button", { name: /^Continue/ }).click();
    expect(await settled(page)).toEqual(pick);

    // the step's sound menu shows the same switch: on, the step's own beds
    // take over; off, the pick comes back
    await page.locator('button[popovertarget="stop-sound"]').click();
    await expect(paths(page)).toHaveAttribute("aria-checked", "false");
    await expect(page.getByRole("button", { name: "Pause all" })).toBeVisible();
    await paths(page).click();
    const own = await settled(page);
    expect(own).not.toEqual([]);
    expect(own).not.toEqual(pick);
    await paths(page).click();
    expect(await settled(page)).toEqual(pick);

    // Pause all and Play reach the pick
    await page.getByRole("button", { name: "Pause all" }).click();
    expect(await settled(page)).toEqual([]);
    await page
      .locator("#stop-sound")
      .getByRole("button", { name: "Play", exact: true })
      .click();
    expect(await settled(page)).toEqual(pick);
  });

  test(`off with nothing picked is silent until Play, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await track(page);
    await page.addInitScript(() =>
      localStorage.setItem("myrtle:sound-paths", "off"),
    );
    await page.goto("/path/in-the-beginning");
    await page.getByRole("button", { name: /^Continue/ }).click();
    expect(await settled(page)).toEqual([]);

    await page.goto("/path");
    await page.getByRole("button", { name: "Next step" }).click();
    expect(await settled(page)).toEqual([]);
    // the pill still offers Play, and what it plays stays along the road
    await page.getByRole("button", { name: "Play the sound" }).click();
    await expect.poll(() => beds(page)).not.toEqual([]);
    const mine = await settled(page);
    await page.getByRole("button", { name: "Next step" }).click();
    expect(await settled(page)).toEqual(mine);
  });

  test(`a paused pick stays paused, and a cleared one leaves the pill, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await track(page);
    await page.addInitScript(() =>
      localStorage.setItem("myrtle:sound-paths", "off"),
    );
    await page.goto("/path");
    await page.getByRole("button", { name: "Next step" }).click();
    await page.getByRole("button", { name: /levels and soundscapes/ }).click();
    const panel = page.locator("#sound-widget-panel");
    const grief = panel.getByRole("button", { name: "Grief" });
    await grief.click();
    await expect.poll(() => beds(page)).toHaveLength(1);

    // the last of the pick turned off: silent, the pill still in reach
    await grief.click();
    expect(await settled(page)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(page.locator("[data-sound-pill]")).toBeVisible();

    // a pick paused, then the switch on: the pause stands until a move
    await page.getByRole("button", { name: /levels and soundscapes/ }).click();
    await grief.click();
    await expect.poll(() => beds(page)).toHaveLength(1);
    await panel.getByRole("button", { name: "Pause the sound" }).click();
    expect(await settled(page)).toEqual([]);
    await paths(page).click();
    await expect(paths(page)).toHaveAttribute("aria-checked", "true");
    expect(await settled(page)).toEqual([]);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Next step" }).click();
    await expect.poll(() => beds(page)).not.toEqual([]);
  });
}
