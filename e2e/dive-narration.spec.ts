import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
// the list the clips were voiced from, in heard order (dive-narration)
import { diveLines, slug } from "../scripts/audio/dive-lines.mjs";

/**
 * A deep dive's sitting read aloud (dive-narration-player). Every line
 * heard has its block on the sitting page (the page's own text, and the
 * quote each lead-in leads into), so every word heard is on screen: the
 * page's lit where it stands, the narrator's own in the caption band. Play
 * starts with the welcome in the band and goes on to the sitting's title,
 * lit word by word.
 *
 * The whole of each sitting, played through at speed with Play pressed at
 * each wait (the quiz's invitation, an interactive part):
 *   DIVE_PLAYTHROUGH=1 [DIVE_WIDTH=390] [DIVE_ONLY=moses/the-world] npx playwright test dive-narration --global-timeout 0
 */
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

type Line = { key: string; text: string; own: boolean; plays?: string };
const DIVES = ["moses", "abraham"];
const sittings = (id: string) =>
  (
    JSON.parse(readFileSync(`content/deep-dives/${id}.json`, "utf8")) as {
      sittings: { id: string; sections: string[] }[];
    }
  ).sittings;

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’']/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);

const fast = (rate: number) => {
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (/\/audio\/(dives|bible)\//.test(this.src)) this.playbackRate = rate;
    return play.call(this);
  };
};

const play = (page: Page) =>
  page.locator('[data-listen] button[aria-label="Play"]');

for (const dive of DIVES)
  test(`every line of ${dive}'s sittings is on its page`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const lines = diveLines(dive) as Line[];
    for (const s of sittings(dive)) {
      await page.goto(`/deep-dives/${dive}/${s.id}`);
      await expect(play(page)).toBeVisible();
      const owners = new Set([s.id, ...s.sections]);
      for (const l of lines.filter((x) => owners.has(x.key.split("/")[0]))) {
        const owner = l.key.split("/")[0];
        if (l.plays) {
          const quote = page.locator(
            `[data-said="dive:${owner}/quote-${slug(l.plays)}"]`,
          );
          await expect(quote, `${l.key} leads into its quote`).toHaveCount(1);
        }
        if (l.own) continue;
        const shown = await page
          .locator(`[data-said="dive:${l.key}"]`)
          .allTextContents();
        expect(shown.length, `${l.key} is on the page`).toBeGreaterThan(0);
        const on = new Set(words(shown.join(" ")));
        const said = words(l.text);
        const found = said.filter((w) => on.has(w)).length;
        expect(
          found / said.length,
          `${l.key}'s words are shown`,
        ).toBeGreaterThanOrEqual(0.9);
      }
    }
  });

for (const width of [1280, 390])
  test(`the welcome is a caption, then the title lights word by word, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(fast, 2);
    await page.goto("/deep-dives/moses/the-story");
    // the player is live once the page has hydrated
    await page.waitForLoadState("networkidle");
    await play(page).click();
    await expect(page.locator(".narr-band[data-shown]")).toContainText(
      "Moses",
      { timeout: 30_000 },
    );
    const lit = page.locator('[data-lit="follow-word"]');
    await expect(lit.first()).toBeAttached({ timeout: 60_000 });
    // the lit word sits on the sitting's opening, the title or question
    const inOpening = await page.evaluate(() => {
      const box = document.querySelector('[data-lit="follow-word"]');
      const host = box?.parentElement;
      return !!host?.closest('header, [data-said$="/opening"]');
    });
    expect(inOpening).toBe(true);
  });

test("a whole sitting plays through, waiting at each quiz", async ({
  page,
}) => {
  test.skip(!process.env.DIVE_PLAYTHROUGH, "DIVE_PLAYTHROUGH=1 to run");
  test.setTimeout(0);
  const width = Number(process.env.DIVE_WIDTH ?? 1280);
  await page.setViewportSize({ width, height: 900 });
  await page.addInitScript(fast, 8);
  // the essay alone: its questions wait for answers (questions-read-aloud)
  await page.addInitScript(() =>
    localStorage.setItem(
      "myrtle-prefs",
      JSON.stringify({ readQuestions: false }),
    ),
  );
  const held: string[] = [];
  page.on("console", (m) => {
    if (/held on a part/.test(m.text())) held.push(m.text());
  });
  const outside: string[] = [];
  // DIVE_ONLY=moses/the-readings,abraham/the-world: those sittings alone
  const only = process.env.DIVE_ONLY?.split(",");
  for (const dive of DIVES)
    for (const s of sittings(dive)) {
      if (only && !only.includes(`${dive}/${s.id}`)) continue;
      await page.goto(`/deep-dives/${dive}/${s.id}`);
      const ring = page.locator(
        '[role="progressbar"][aria-label="Where in this sitting"]',
      );
      let waits = 0;
      let lit = 0;
      for (let i = 0; i < 2000; i++) {
        if ((await ring.getAttribute("aria-valuenow")) === "100") break;
        if (await play(page).isVisible()) {
          waits++;
          await play(page).click();
        }
        if (await page.locator('[data-lit="follow-word"]').count()) lit++;
        // the lit word's box stays inside its block, so a word at a line's
        // start or end keeps both rounds (design round 1)
        const out = await page.evaluate(() =>
          [
            ...document.querySelectorAll<HTMLElement>(
              '[data-lit="follow-word"]',
            ),
          ]
            .filter((b) => {
              // against the block's padding box, unrounded
              const host = b.parentElement!;
              const h = host.getBoundingClientRect();
              const left = h.left + host.clientLeft;
              const right =
                h.right - parseFloat(getComputedStyle(host).borderRightWidth);
              const r = b.getBoundingClientRect();
              return r.left < left - 0.01 || r.right > right + 0.01;
            })
            .map((b) => {
              const h = b.parentElement!.getBoundingClientRect();
              const r = b.getBoundingClientRect();
              return `${b.parentElement!.textContent!.slice(0, 40)} (box ${r.left.toFixed(1)} to ${r.right.toFixed(1)}, block ${h.left.toFixed(1)} to ${h.right.toFixed(1)})`;
            }),
        );
        outside.push(...out.map((t) => `${dive}/${s.id}: ${t}`));
        await page.waitForTimeout(500);
      }
      expect(
        await ring.getAttribute("aria-valuenow"),
        `${dive}/${s.id} ended`,
      ).toBe("100");
      // the first Play, and a wait at each section's quiz at least
      expect(waits, `${dive}/${s.id} waited`).toBeGreaterThan(
        s.sections.length,
      );
      expect(lit, `${dive}/${s.id} lit words`).toBeGreaterThan(10);
      console.log(`${dive}/${s.id}: ${waits} plays, ${lit} lit samples`);
    }
  expect(held).toEqual([]);
  expect([...new Set(outside)]).toEqual([]);
});
