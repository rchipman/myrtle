import { expect, test, type Page } from "@playwright/test";
import { chooseMode } from "./choose-mode";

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

/** Opens a step's sound menu with the switch turned off in it. */
async function offInMenu(page: Page) {
  await page.locator('button[popovertarget="stop-sound"]').click();
  await expect(paths(page)).toHaveAttribute("aria-checked", "true");
  // the Path's choice: nothing to pick
  await expect(
    page.getByRole("button", { name: /Choose another/ }),
  ).toHaveCount(0);
  await paths(page).click();
}

// one step read aloud, one with no reading of its own
for (const [step, aloud] of [
  ["in-the-beginning", true],
  ["out-with-the-sheep", false],
] as const)
  for (const width of [1280, 390])
    test(`off, a step's menu picks the music and the scene, ${step} ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await track(page);
      await page.goto(`/path/${step}`);
      await page.getByRole("button", { name: /^Continue/ }).click();
      await offInMenu(page);
      const menu = page.locator("#stop-sound");
      const music = menu.getByRole("button", { name: /^Music: / });
      const scene = menu.getByRole("button", { name: /^Sound of the scene: / });
      await expect(music).toBeVisible();
      await expect(scene).toBeVisible();
      if (aloud)
        await expect(
          menu.getByRole("button", { name: /^Narration: / }),
        ).toHaveCount(0);

      // a tap plays it at once, and the list stays for another
      await music.click();
      const list = page.getByRole("dialog", { name: "Choose the music" });
      await expect(list.getByRole("radio").first()).toHaveAccessibleName(
        "None",
      );
      await list.getByText("Grief", { exact: true }).click();
      await expect.poll(() => beds(page)).toHaveLength(1);
      await list.getByText("Holy ground", { exact: true }).click();
      await expect(list).toBeVisible();
      await expect(
        list.getByRole("radio", { name: "Holy ground" }),
      ).toBeChecked();
      await expect(music).toHaveAccessibleName(/^Music: Holy ground/);

      // Escape closes the list alone; so does a tap outside
      await page.keyboard.press("Escape");
      await expect(list).toBeHidden();
      await expect(menu).toBeVisible();
      await expect(music).toBeFocused();
      await music.click();
      await expect(list).toBeVisible();
      await page.mouse.click(width - 5, 5);
      await expect(list).toBeHidden();
      await expect(menu).toBeVisible();

      // the scene by keyboard alone
      await scene.focus();
      await page.keyboard.press("Enter");
      const scenes = page.getByRole("dialog", {
        name: "Choose the sound of the scene",
      });
      await expect(scenes.getByRole("radio", { name: "None" })).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(scenes.getByRole("radio").nth(1)).toBeChecked();
      await expect(scene).toHaveAccessibleName(/: Waves/);
      const pick = await settled(page);
      expect(pick).toHaveLength(2);

      // on, the step's own sound and no lists; off, the picks are back
      await page.keyboard.press("Escape");
      await paths(page).click();
      await expect(music).toHaveCount(0);
      expect(await settled(page)).not.toEqual(pick);
      await paths(page).click();
      expect(await settled(page)).toEqual(pick);

      // None quiets the one layer
      await scene.click();
      await scenes.getByText("None", { exact: true }).click();
      expect(await settled(page)).toHaveLength(1);
      await scenes.getByText("Waves", { exact: true }).click();
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();

      // on to the board: the corner widget holds the same picks
      await page.getByRole("link", { name: /^Leave this step/ }).click();
      await page.waitForURL((u) => !u.pathname.endsWith(step));
      expect(await settled(page)).toEqual(pick);
      await page
        .getByRole("button", { name: /levels and soundscapes/ })
        .click();
      const panel = page.locator("#sound-widget-panel");
      for (const name of ["Holy ground", "Waves"])
        await expect(
          panel.getByRole("button", { name, exact: true }),
        ).toHaveAttribute("aria-pressed", "true");
    });

test("a pick leaves no gap in the narration", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await track(page);
  await chooseMode(page, "scholar");
  await page.addInitScript(() => {
    localStorage.setItem("myrtle:sound-paths", "off");
    localStorage.setItem(
      "myrtle-prefs",
      JSON.stringify({ narrationOptionsSeen: 1 }),
    );
  });
  await page.goto("/path/in-the-beginning");
  await page.waitForTimeout(1500);
  await page.locator('[data-listen] button[aria-label="Play"]').click();
  /** The narrator's clip now playing, and how far in it is. */
  const voice = () =>
    page.evaluate(() => {
      const a = [
        ...(window as unknown as { __audios: Set<HTMLMediaElement> }).__audios,
      ].find((x) => !x.paused && x.src.includes("/audio/paths/"));
      return a && { src: a.src, at: a.currentTime, now: performance.now() };
    });
  await expect.poll(async () => (await voice())?.at ?? 0).toBeGreaterThan(0.2);
  await page.locator('button[popovertarget="stop-sound"]').click();
  await page.getByRole("button", { name: /^Music: / }).click();
  const before = (await voice())!;
  await page
    .getByRole("dialog", { name: "Choose the music" })
    .getByText("Grief", { exact: true })
    .click();
  await expect.poll(() => beds(page)).toHaveLength(1);
  const after = (await voice())!;
  expect(after.src).toBe(before.src);
  // as much was said as time went by
  const gap = (after.now - before.now) / 1000 - (after.at - before.at);
  expect(gap).toBeLessThan(0.25);
});

test("a step with no sound of its own still has the menu to pick in", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await track(page);
  const sound = page.locator('button[popovertarget="stop-sound"]');
  await page.goto("/path/let-it-be-to-me");
  await expect(page.getByRole("button", { name: /^Continue/ })).toBeVisible();
  await expect(sound).toHaveCount(0);
  await page.evaluate(() => localStorage.setItem("myrtle:sound-paths", "off"));
  await page.reload();
  await sound.click();
  await page.getByRole("button", { name: /^Sound of the scene: / }).click();
  await page.getByText("Waves", { exact: true }).click();
  await expect.poll(() => beds(page)).toHaveLength(1);
  // the switch on again: quiet, and still in reach
  await page.keyboard.press("Escape");
  await paths(page).click();
  expect(await settled(page)).toEqual([]);
  await expect(paths(page)).toBeVisible();
});

test("None under Pause all starts nothing, and a list that failed comes on reopening", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await track(page);
  await page.addInitScript(() =>
    localStorage.setItem("myrtle:sound-paths", "off"),
  );
  let down = true;
  let answer = () => {};
  const slow = new Promise<void>((done) => (answer = done));
  await page.route("**/api/sounds", async (r) => {
    if (down) return r.abort();
    await slow;
    await r.continue();
  });
  await page.goto("/path/in-the-beginning");
  await page.locator('button[popovertarget="stop-sound"]').click();
  const menu = page.locator("#stop-sound");
  const music = menu.getByRole("button", { name: /^Music: / });
  const list = page.getByRole("dialog", { name: "Choose the music" });
  await music.click();
  await expect(list.getByRole("radio")).toHaveCount(1);
  await expect(list.getByText("The rest didn't load")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(list).toBeHidden();
  down = false;
  await music.click();
  // a slow second try reads as loading, not as failed
  await expect(list).toBeVisible();
  await expect(list.getByText("The rest didn't load")).toBeHidden();
  await expect(list.getByRole("radio")).toHaveCount(1);
  answer();
  await list.getByText("Grief", { exact: true }).click();
  await page.keyboard.press("Escape");
  await menu.getByRole("button", { name: /^Sound of the scene: / }).click();
  await page.getByText("Waves", { exact: true }).click();
  await page.keyboard.press("Escape");
  await expect.poll(() => beds(page)).toHaveLength(2);

  await page.getByRole("button", { name: "Pause all" }).click();
  expect(await settled(page)).toEqual([]);
  await music.click();
  await list.getByText("None", { exact: true }).click();
  await expect(music).toHaveAccessibleName(/^Music: None/);
  expect(await settled(page)).toEqual([]);
  await page.keyboard.press("Escape");
  await menu.getByRole("button", { name: "Play", exact: true }).click();
  expect(await settled(page)).toHaveLength(1);
});
