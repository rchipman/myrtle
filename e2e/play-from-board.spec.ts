import { expect, test, type Page } from "@playwright/test";

/**
 * Play from the board (path-narration-play-from-stepper): the chosen stop's
 * card on a narrated path's board has a Play beside its stamp; pressed, the
 * stop opens with its deck sliding up and the narrator reads its first part
 * without a second tap. A stop not yet open has no Play. No autoplay flag:
 * the board's tap is the only gesture, as for a reader.
 */

/** Every audio element that was ever played. */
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

/** A reader who chose Scholar: the board's stops open in order. */
const scholar = (page: Page) =>
  page.addInitScript(() =>
    localStorage.setItem(
      "myrtle-progress-2",
      JSON.stringify({ v: 2, mode: { mode: "scholar", at: 1 } }),
    ),
  );

/** The narrator's clips playing now. */
const voicePlaying = (page: Page) =>
  page.evaluate(() =>
    [...(window as unknown as { __audios: Set<HTMLMediaElement> }).__audios]
      .filter((a) => !a.paused && a.src.includes("/audio/paths/"))
      .map((a) => a.src),
  );

for (const width of [1280, 390]) {
  test(`Play on the board starts the stop read aloud, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await track(page);
    await page.goto("/path");
    const play = page.getByRole("button", {
      name: "Listen to In the beginning",
    });
    await expect(play).toBeVisible();
    await play.click();
    await page.waitForURL(/\/path\/in-the-beginning$/);
    const slid = await page.evaluate(() =>
      document
        .querySelector(".focus-card")
        ?.getAnimations()
        .some((a) =>
          (a.effect as KeyframeEffect | null)
            ?.getKeyframes()
            .some((k) => String(k.translate ?? "").includes("110%")),
        ),
    );
    // the deck's slide up, seen as it runs
    expect(slid).toBe(true);
    // the narrator reads the first step, its foot bar showing Pause
    await expect
      .poll(() => voicePlaying(page), { timeout: 10_000 })
      .not.toEqual([]);
    await expect(
      page.locator('[data-listen] button[aria-label="Pause"]'),
    ).toBeVisible();
    expect(await voicePlaying(page)).toEqual([
      expect.stringContaining("/in-the-beginning--"),
    ]);
    expect(new URL(page.url()).hash).toBe("");
  });

  test(`a Scholar's stop not yet open has no Play, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await scholar(page);
    await page.goto("/path");
    await page.getByRole("button", { name: "Next stop" }).click();
    await page.getByRole("button", { name: "Next stop" }).click();
    await expect(page.getByText(/stamp it to open this stop/)).toBeVisible();
    await expect(page.getByRole("button", { name: /^Listen to / })).toHaveCount(
      0,
    );
  });

  // explorer-stops-open: an Explorer (the default) finds every stop open
  test(`an Explorer's third stop is open with its Play, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/path");
    await page.getByRole("button", { name: "Next stop" }).click();
    await page.getByRole("button", { name: "Next stop" }).click();
    await expect(
      page.getByRole("link", { name: /Walk the path/ }),
    ).toBeVisible();
    await expect(page.getByText(/stamp it to open this stop/)).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /^Listen to / }),
    ).toBeVisible();
  });
}

test("reduced motion: a plain cut, then the narrator reads", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await track(page);
  await page.goto("/path");
  await page
    .getByRole("button", { name: "Listen to In the beginning" })
    .click();
  await page.waitForURL(/\/path\/in-the-beginning$/);
  await expect
    .poll(() => voicePlaying(page), { timeout: 10_000 })
    .not.toEqual([]);
  await expect(
    page.locator('[data-listen] button[aria-label="Pause"]'),
  ).toBeVisible();
});

test("a stop kept from an earlier visit starts again from its top", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await track(page);
  await page.goto("/path");
  await page.getByRole("link", { name: /Walk the path/ }).click();
  await page.waitForURL(/\/path\/in-the-beginning/);
  // into the next step, then back to the board the way a reader goes
  const head = page.locator(".focus-card-head");
  await expect(head).toContainText("Slide 1 of");
  // the keys answer once the deck has hydrated
  await page.waitForTimeout(1500);
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(300);
  }
  await expect(head).not.toContainText("Slide 1 of");
  await page.locator('a[href="/path"]').first().click();
  await page.waitForURL(/\/path$/);
  await page
    .getByRole("button", { name: "Listen to In the beginning" })
    .click();
  await page.waitForURL(/\/path\/in-the-beginning/);
  await expect
    .poll(() => voicePlaying(page), { timeout: 10_000 })
    .not.toEqual([]);
  await expect(head).toContainText("Slide 1 of");
});
