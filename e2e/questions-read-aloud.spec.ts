import { readFileSync, readdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { chooseMode } from "./choose-mode";

/**
 * Questions read aloud (questions-read-aloud, mock A), in the three places
 * they are asked: an idea's deck, a Path stop's checks and a dive's sitting.
 * Right goes on to the why; wrong is a nudge that never gives the answer,
 * then a wait, then right.
 */
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

type Q = {
  id: string;
  prompt: string;
  choices: string[];
  answer: number;
};
const load = (f: string) => JSON.parse(readFileSync(f, "utf8"));
const QUIZZES = "content/books/jonah/quizzes";
const all: { quiz: string; q: Q }[] = [
  ...readdirSync(QUIZZES).flatMap((f) => {
    const quiz = load(`${QUIZZES}/${f}`);
    return quiz.questions.map((q: Q) => ({ quiz: quiz.id, q }));
  }),
  ...load("content/deep-dives/moses.json").sections.flatMap(
    (s: { questions: Q[] }) =>
      s.questions.map((q) => ({ quiz: "deep-dive-moses", q })),
  ),
];

/** Every clip played, by its file, and all of them fast. */
async function listen(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __said: string[] };
    w.__said = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      const file = this.src.split("/").at(-1)!.split("?")[0];
      if (!this.loop && /\/audio\//.test(this.src)) {
        const set = window as unknown as {
          __rate?: number;
          __slowAsk?: boolean;
        };
        this.playbackRate =
          set.__slowAsk && /-ask\.mp3$/.test(file) ? 0.25 : (set.__rate ?? 6);
        (window as unknown as { __voice: HTMLMediaElement }).__voice = this;
        if (w.__said.at(-1) !== file) w.__said.push(file);
      }
      return play.call(this);
    };
  });
}
const said = (page: Page) =>
  page.evaluate(() => (window as unknown as { __said: string[] }).__said);
const last = async (page: Page) => (await said(page)).at(-1) ?? "";
const ring = (page: Page, name: "Play" | "Pause") =>
  page.locator(`[data-listen] button[aria-label="${name}"]:visible`);

/** The card whose question was last read, and its content. */
async function asked(page: Page) {
  await expect.poll(() => last(page), { timeout: 90_000 }).toMatch(/-ask\.mp3/);
  const file = await last(page);
  const found = all.find((x) => file.includes(`${x.quiz}--${x.q.id}-ask`))!;
  expect(found, file).toBeTruthy();
  const prompt = page
    .locator("[data-prompt]:visible")
    .filter({ hasText: found.q.prompt });
  await expect(prompt).toHaveCount(1);
  const root = page
    .locator("div,section,fieldset")
    .filter({ has: prompt })
    .filter({ has: page.locator("[data-choice]") })
    .last();
  const choice = (i: number) =>
    root.getByRole("button", { name: found.q.choices[i] }).first();
  return { ...found, root, choice };
}
/** Waiting for the reader: nothing plays, and Play is offered. */
const waits = (page: Page) =>
  expect(ring(page, "Play")).toBeVisible({ timeout: 30_000 });

const wrongOf = (q: Q) => (q.answer + 1) % q.choices.length;

async function wrongThenRight(page: Page) {
  const { q, quiz, root, choice } = await asked(page);
  await waits(page);
  await choice(wrongOf(q)).click();
  await expect.poll(() => last(page)).toMatch(/nudge-\d+\.mp3/);
  await expect(root.getByText("Not quite.")).toBeVisible();
  // the answer is not given, on the page or aloud
  await expect(root.locator("[data-why]")).toHaveCount(0);
  await waits(page);
  await root.getByRole("button", { name: "Try again" }).click();
  await expect(choice(wrongOf(q))).toBeDisabled();
  await choice(q.answer).click();
  await expect.poll(() => said(page)).toContain(`${quiz}--${q.id}-why.mp3`);
  await expect(root.locator("[data-why]")).toBeVisible();
  const heard = await said(page);
  expect(heard.some((f) => /right-\d+\.mp3/.test(f))).toBe(true);
}
async function right(page: Page) {
  const { q, quiz, choice } = await asked(page);
  await choice(q.answer).click();
  await expect.poll(() => said(page)).toContain(`${quiz}--${q.id}-why.mp3`);
}
const fits = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    )
    .toBeLessThanOrEqual(0);

for (const width of [1280, 390]) {
  test(`an idea's deck reads its questions, ${width}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 844 });
    await listen(page);
    // the card held already, so the deck asks for no page to be read first
    await page.addInitScript(() =>
      localStorage.setItem(
        "myrtle-progress-2",
        JSON.stringify({
          v: 2,
          takes: [
            { idea: "running-from-god", at: 1, day: "2026-12-01", seq: 1 },
          ],
          // and shown, so its celebration doesn't play
          seen: { "card:running-from-god": 1 },
        }),
      ),
    );
    await page.goto("/read/jonah/open/running-from-god");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("[data-listen]")).toHaveCount(0);
    for (let i = 0; i < 20; i++) {
      if (await page.locator("[data-prompt]:visible").count()) break;
      await page
        .getByRole("button", {
          name: /^(Start reading|Next$|Level up your card)/,
        })
        .first()
        .click();
      await page.waitForTimeout(400);
    }
    await fits(page);
    await ring(page, "Play").click();
    await wrongThenRight(page);
    await waits(page);
    await page.screenshot({ path: `test-results/questions-deck-${width}.png` });
    // it never turns the page; the reader does, and the next is read
    const n = (await said(page)).length;
    await page.waitForTimeout(800);
    expect((await said(page)).length).toBe(n);
    await page.getByRole("button", { name: /Next question/ }).click();
    await right(page);
  });

  test(`a Path stop reads its checks, ${width}`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height: 844 });
    await chooseMode(page, "scholar");
    await listen(page);
    await page.goto("/path/jonah-runs#check-1");
    await page.waitForLoadState("networkidle");
    await ring(page, "Play").click();
    await wrongThenRight(page);
    await waits(page);
    await fits(page);
    await page.screenshot({ path: `test-results/questions-path-${width}.png` });
    const step = new URL(page.url()).hash;
    await page.waitForTimeout(1500);
    expect(new URL(page.url()).hash).toBe(step);
    await page.keyboard.press("ArrowRight");
    await right(page);
  });

  test(`a dive's one Play covers a quiz and goes on, ${width}`, async ({
    page,
  }) => {
    test.setTimeout(400_000);
    await page.setViewportSize({ width, height: 844 });
    await listen(page);
    await page.goto("/deep-dives/moses/the-story");
    await page.waitForLoadState("networkidle");
    await ring(page, "Play").click();
    // On, part by part, to the quiz's invitation
    for (let i = 0; i < 80; i++) {
      if ((await said(page)).some((f) => /count-1-of-3/.test(f))) break;
      if (!(await last(page)).includes("quiz"))
        await page.getByRole("button", { name: "On a part" }).click();
      await page.waitForTimeout(500);
    }
    await wrongThenRight(page);
    await expect
      .poll(() => said(page), { timeout: 40_000 })
      .toContain("_say--count-2-of-3.mp3");
    await page.screenshot({ path: `test-results/questions-dive-${width}.png` });
    await right(page);
    await expect
      .poll(() => said(page), { timeout: 40_000 })
      .toContain("_say--count-3-of-3.mp3");
    await right(page);
    // the essay goes on by itself
    await expect
      .poll(() => last(page), { timeout: 60_000 })
      .not.toMatch(/-why|-ask|right-|count-/);
    await expect(ring(page, "Pause")).toBeVisible();
  });
}

test("the switch turns them off, on a stop's first question", async ({
  page,
}) => {
  await chooseMode(page, "scholar");
  await listen(page);
  await page.goto("/path/jonah-runs#check-1");
  await page.waitForLoadState("networkidle");
  const flip = page.getByRole("switch", { name: "Read the questions" });
  await expect(flip.first()).toBeVisible();
  await flip.first().click();
  await ring(page, "Play").click();
  await page.waitForTimeout(6000);
  expect((await said(page)).filter((f) => /-ask/.test(f))).toEqual([]);
});

/** The first question at a stop, being read. */
async function atFirst(page: Page) {
  await chooseMode(page, "scholar");
  await listen(page);
  await page.goto("/path/jonah-runs#check-1");
  await page.waitForLoadState("networkidle");
  await ring(page, "Play").click();
  return asked(page);
}

test("the switch turned off stops the question being read", async ({
  page,
}) => {
  // the question slowed from its start, so it cannot reach its end by itself
  // before the switch is turned off, however busy the machine
  await page.addInitScript(() => {
    (window as unknown as { __slowAsk: boolean }).__slowAsk = true;
  });
  await atFirst(page);
  const voice = () =>
    page.evaluate(() => {
      const el = (window as unknown as { __voice: HTMLMediaElement }).__voice;
      el.playbackRate = 0.25;
      return { paused: el.paused, ended: el.ended };
    });
  expect(await voice()).toEqual({ paused: false, ended: false });
  await page.getByRole("switch", { name: "Read the questions" }).click();
  await expect.poll(voice).toEqual({ paused: true, ended: false });
  const heard = await said(page);
  await page.waitForTimeout(2500);
  expect(await said(page)).toEqual(heard);
});

test("an answer after Pause all is not read", async ({ page }) => {
  const { q, choice } = await atFirst(page);
  await waits(page);
  await page.locator('button[popovertarget="stop-sound"]:visible').click();
  await page.getByRole("button", { name: "Pause all" }).click();
  await page.keyboard.press("Escape");
  const heard = await said(page);
  await choice(wrongOf(q)).click();
  await expect(page.getByText("Not quite.")).toBeVisible();
  await page.waitForTimeout(1500);
  expect(await said(page)).toEqual(heard);
});

test("a miss at once is not talked over by the question", async ({ page }) => {
  await atFirst(page);
  await right(page);
  await waits(page);
  await page.keyboard.press("ArrowRight");
  // the second question's wrong choice, before its reading begins
  const prompt = (await page
    .locator("[data-prompt]:visible")
    .first()
    .textContent())!.trim();
  const { quiz, q } = all.find((x) => x.q.prompt === prompt)!;
  await page.keyboard.press(String(wrongOf(q) + 1));
  await expect.poll(() => last(page)).toMatch(/nudge-\d+\.mp3/);
  await page.waitForTimeout(2000);
  expect(await said(page)).not.toContain(`${quiz}--${q.id}-ask.mp3`);
});

test("going back to an answered question does not read it again", async ({
  page,
}) => {
  await atFirst(page);
  await right(page);
  await waits(page);
  const first = page.locator("[data-prompt]:visible").first();
  const prompt = await first.textContent();
  await page.keyboard.press("ArrowRight");
  await expect(first).not.toHaveText(prompt!);
  await asked(page);
  await waits(page);
  const heard = await said(page);
  await page.keyboard.press("ArrowLeft");
  await expect(first).toHaveText(prompt!);
  await page.waitForTimeout(2000);
  expect(await said(page)).toEqual(heard);
});

/** The answer rows lit now, by their place in the question. */
const rowsLit = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("[data-choice]")]
      .filter((c) => c.getClientRects().length)
      .flatMap((c, i) =>
        c.closest(".lit-row")?.hasAttribute("data-reading") ? [i] : [],
      ),
  );
/** Slows the voice, now and from here on, so a row can be looked at. */
const slow = (page: Page, rate: number) =>
  page.evaluate((r) => {
    const w = window as unknown as {
      __voice: HTMLMediaElement;
      __rate: number;
    };
    w.__rate = w.__voice.playbackRate = r;
  }, rate);

for (const theme of ["parchment", "ink"] as const)
  test(`each answer's row is lit as it is read, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({
      colorScheme: theme === "ink" ? "dark" : "light",
      reducedMotion: "reduce",
    });
    const { q, choice } = await atFirst(page);
    await waits(page);
    await slow(page, 1);
    await ring(page, "Play").click();
    // every row in turn, one at a time, and none while the question is read
    const seen: string[] = [];
    await expect
      .poll(
        async () => {
          const now = (await rowsLit(page)).join("+");
          if (now !== seen.at(-1)) seen.push(now);
          return seen.length > 1 && now === "";
        },
        { timeout: 30_000, intervals: [60] },
      )
      .toBe(true);
    expect(seen).toEqual(["", ...q.choices.map((_, i) => `${i}`), ""]);

    // again: the word can be seen on its lit row, not only found in the page
    await ring(page, "Play").click();
    await expect
      .poll(() => rowsLit(page), { timeout: 30_000, intervals: [60] })
      .toEqual([1]);
    await slow(page, 0.1);
    const word = page.locator(
      '.lit-row[data-reading] [data-lit="follow-word"]',
    );
    await expect(word).toHaveCount(1);
    const clip = (await word.boundingBox())!;
    const lit = await page.screenshot({ clip });
    await page.screenshot({ path: `test-results/choice-lit-${theme}.png` });
    await page.addStyleTag({
      content: "[data-lit] { visibility: hidden !important }",
    });
    expect(lit.equals(await page.screenshot({ clip }))).toBe(false);

    // Pause takes the row's light, Play brings it back, a pick clears it
    await ring(page, "Pause").click();
    await expect.poll(() => rowsLit(page)).toEqual([]);
    await ring(page, "Play").click();
    await slow(page, 0.1);
    await expect.poll(() => rowsLit(page)).toEqual([1]);
    await choice(wrongOf(q)).click();
    expect(await rowsLit(page)).toEqual([]);
    await expect.poll(() => last(page)).toMatch(/nudge-\d+\.mp3/);
    expect(await rowsLit(page)).toEqual([]);
  });
