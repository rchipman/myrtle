import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { chooseMode } from "./choose-mode";

/**
 * A stop's stamp needs every slide its mode asks for read
 * (stamp-needs-every-slide-read, Rob, 2026-12-25: "skipping from the first
 * slide to the end slide should not earn a stamp"). The page's clock is
 * run forward on each slide, past the longest a slide asks a reader to
 * stay (12 seconds), so the test doesn't wait for real.
 * The fake clock holds animation frames too, so clicks skip the wait for a
 * button to stand still.
 */
const SESSION = "flood-and-tower";
const STOP = `/path/${SESSION}`;

/** The `seen` marks the reader's records keep. */
const seen = (page: Page) =>
  page.evaluate(() => {
    const raw = localStorage.getItem("myrtle-progress-2");
    return Object.keys(
      (raw && (JSON.parse(raw) as { seen?: object }).seen) || {},
    );
  });
/** A button that goes back has a left arrow, before its words (the first node
 * itself: a :first-child selector would pass over the words). */
const arrowLeads = (button: Locator) =>
  expect
    .poll(() =>
      button.evaluate((b) => {
        const at = b.firstChild;
        return at instanceof SVGElement && at.matches(".lucide-arrow-left");
      }),
    )
    .toBe(true);
const stamped = async (page: Page) =>
  (await seen(page)).some(
    (k) => k.startsWith("stop:") && k.endsWith(`:${SESSION}`),
  );

const slide = async (page: Page) => {
  const t = await page
    .locator(".focus-card-head [aria-live]")
    .first()
    .textContent();
  const m = /Slide (\d+) of (\d+)/.exec(t ?? "");
  return m ? [Number(m[1]), Number(m[2])] : [0, 0];
};

/** Every slide in turn, each left on screen long enough, questions
 * answered (each choice in turn until one is right: a miss asks again). */
async function readThrough(page: Page) {
  for (let guard = 0; guard < 80; guard++) {
    if (decodeURIComponent(new URL(page.url()).hash) === "#stamp") return;
    // Reflect holds only the reflection
    if (decodeURIComponent(new URL(page.url()).hash) === "#reflect")
      await expect(
        page.locator("#reflect").getByText(/slides|stamp/i),
      ).toHaveCount(0);
    // the earned card's celebration closes first
    const card = page
      .getByRole("dialog")
      .filter({ hasText: "You earned the card" });
    if (await card.count()) {
      await card.getByRole("button", { name: "Close" }).last().click();
      await page.clock.runFor(1000);
    }
    const option = page
      .locator(
        "section[data-step]:is([id^=check-], #review):not([hidden]) button:visible",
      )
      .filter({ hasText: /^[ABCD][A-Z]/ });
    const next = page.getByRole("button", {
      name: /^(Next question|See how you did)/,
    });
    // a question waiting for its answer shows no way on until answered
    if ((await option.count()) && !(await next.count())) {
      const again = page.getByRole("button", { name: "Try again" });
      if (await again.count()) await again.first().click({ force: true });
      const left = option.and(page.locator(":not(:disabled)"));
      if (await left.count()) await left.first().click({ force: true });
      if (!(await next.count())) continue;
    }
    if (await next.count()) {
      await page.clock.runFor(500);
      // a toast (progress saved in this browser) can stand over the button
      const toast = page.getByRole("button", { name: "Dismiss" });
      if (await toast.count()) await toast.first().click({ force: true });
      // on a slow machine the last click may only now turn the question,
      // taking this button with it: the next pass looks again
      await next
        .first()
        .click({ force: true, timeout: 3000 })
        .catch(() => {});
      continue;
    }
    // the deck settles its slide in a frame, then its timer starts: let
    // both happen before the long run forward
    await page.clock.runFor(500);
    await page.waitForTimeout(100);
    await page.clock.runFor(13_000);
    await page.keyboard.press("ArrowRight");
    await page.clock.runFor(300);
  }
  throw new Error("never reached the stamp slide");
}

for (const width of [390, 1280]) {
  test(`skipping to the last slide earns no stamp and names what's left, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await chooseMode(page, "explorer");
    await page.goto(STOP);
    await expect.poll(async () => (await slide(page))[1]).toBeGreaterThan(1);
    await page.goto(`${STOP}#stamp`);
    const own = page.locator("[data-stamp-slide]");
    await expect(own).toContainText("is not stamped yet");
    await expect(own.locator("[data-slides-left]")).toContainText(
      /You have read \d+ of \d+ slides/,
    );
    const back = own.getByRole("button", { name: /^Pick up at/ });
    await expect(back).toBeInViewport();
    await arrowLeads(back);
    expect(await stamped(page)).toBe(false);
    // the ring and the bar at the top leave the same slides open
    const open = await own.locator('[data-mark="unread"]').count();
    const all = await own.locator("[data-mark]").count();
    expect(open).toBeGreaterThan(1);
    await expect(own.locator("[data-slides-left]")).toContainText(
      `${all - open} of ${all} slides`,
    );
    await expect(
      page.getByRole("button", { name: /^Part \d+ of \d+: .*, unread$/ }),
    ).not.toHaveCount(0);
    // the list folds past three, and opens to the rest
    await expect(own.getByRole("listitem")).toHaveCount(3);
    await own.getByRole("button", { name: /^Show \d+ more/ }).click();
    expect(await own.getByRole("listitem").count()).toBeGreaterThan(4);
    // its button turns the deck back to the first slide not read
    await back.click();
    await expect.poll(async () => (await slide(page))[0]).toBe(1);
  });
}

for (const mode of ["explorer", "scholar"] as const) {
  test(`reading every slide earns the stamp, ${mode}, 1280`, async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await page.clock.install();
    await page.setViewportSize({ width: 1280, height: 900 });
    await chooseMode(page, mode);
    await page.goto(STOP);
    // hydrated: the deck marks its place only in the browser
    await page.locator("[data-flow]").first().waitFor({ state: "attached" });
    await readThrough(page);
    await page.clock.runFor(1000);
    await expect.poll(() => stamped(page)).toBe(true);
    await expect(page.locator("[data-slides-left]")).toHaveCount(0);
    await expect(page.locator("[data-stamp-slide]")).toContainText(
      "is stamped",
    );
    await expect(
      page.locator('[data-stamp-slide] [data-mark="unread"]'),
    ).toHaveCount(0);
  });
}

/**
 * A question slide is read only once answered (question-slide-read-needs-
 * answer, Rob: "Yes fix"): a Scholar reader who reads every other slide and
 * leaves the questions on screen unanswered, then moves past them, earns no
 * stamp; time on a question never counts.
 */
test("questions left unanswered earn no stamp, scholar, 1280", async ({
  page,
}) => {
  test.setTimeout(240_000);
  await page.clock.install();
  await page.setViewportSize({ width: 1280, height: 900 });
  await chooseMode(page, "scholar");
  await page.goto(STOP);
  await page.locator("[data-flow]").first().waitFor({ state: "attached" });
  let skipped = 0;
  for (let guard = 0; guard < 80; guard++) {
    if (decodeURIComponent(new URL(page.url()).hash) === "#stamp") break;
    const asking = page.locator(
      "section[data-step]:is([id^=check-], #review):not([hidden])",
    );
    if (await asking.count()) {
      // long on screen, never answered, then on to the next step
      await page.clock.runFor(500);
      await page.waitForTimeout(100);
      await page.clock.runFor(13_000);
      const next = await page.evaluate(() => {
        const all = [...document.querySelectorAll("section[data-step]")];
        const at = all.findIndex((s) => !s.hasAttribute("hidden"));
        return all[at + 1]?.id;
      });
      skipped++;
      await page.evaluate((id) => (location.hash = id), next);
      await page.clock.runFor(300);
      continue;
    }
    await page.clock.runFor(500);
    await page.waitForTimeout(100);
    await page.clock.runFor(13_000);
    await page.keyboard.press("ArrowRight");
    await page.clock.runFor(300);
  }
  expect(skipped).toBeGreaterThan(0);
  // the stamp is only given on its own slide: a loop that stalled short of it
  // would pass without testing the hold
  expect(decodeURIComponent(new URL(page.url()).hash)).toBe("#stamp");
  await page.clock.runFor(1000);
  expect(await stamped(page)).toBe(false);
  await expect(page.locator("[data-slides-left]")).toContainText(
    /You have read \d+ of/,
  );
});

/**
 * A key idea's card waits for its pages the same way
 * (idea-card-needs-every-card-read, Rob: "same for the card on an idea
 * deck"): paged through at speed, the last page leads to no card, only
 * the count and a way back to the first page not read. Read, Next turns the
 * card over with nothing to tap (idea-deck-end-buttons, Rob: "don't ask just
 * give it them"), whatever the mode, and its questions are offered there.
 */
const IDEA = "/read/ruth/open/boaz-notices";
const forward = (page: Page) =>
  page.getByRole("button", {
    name: /^(Start reading|Next)$/,
  });

const levelUp = (page: Page) =>
  page.getByRole("button", { name: /^Level up your card: / });
const takes = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    (
      JSON.parse(localStorage.getItem("myrtle-progress-2") ?? "{}").takes ?? []
    ).map((t: { idea: string }) => t.idea),
  );

async function pageThrough(page: Page, dwell: number) {
  for (let guard = 0; guard < 20; guard++) {
    if (await page.locator("[data-pages-left]").count()) return;
    const go = forward(page).first();
    if (!(await go.count())) return;
    if (dwell) {
      await page.clock.runFor(500);
      await page.waitForTimeout(100);
      await page.clock.runFor(dwell);
    }
    await go.click({ force: true });
    await page.clock.runFor(300);
  }
}

for (const mode of ["explorer", "scholar"] as const) {
  test(`an idea paged through at speed earns no card, ${mode}, 390`, async ({
    page,
  }) => {
    await page.clock.install();
    await page.setViewportSize({ width: 390, height: 844 });
    await chooseMode(page, mode);
    await page.goto(IDEA);
    await forward(page).first().waitFor();
    await pageThrough(page, 0);
    await expect(page.locator("[data-pages-left]")).toContainText(
      /^To earn the card, read the pages you skipped: \d+ of \d+ read\.$/,
    );
    // it goes back, so its arrow points left and comes before the words
    const back = page.getByRole("button", { name: /^Back to page \d+$/ });
    await arrowLeads(back);
    await expect(back.locator("svg")).toHaveCount(1);
    // the forward key never jumps back; the back key is still a page back
    const at = page.getByText(/^Page \d+ of \d+$/).first();
    const last = (await at.textContent())!;
    await page.keyboard.press("ArrowRight");
    await page.clock.runFor(300);
    await expect(at).toHaveText(last);
    await page.keyboard.press("ArrowLeft");
    await page.clock.runFor(300);
    await expect(at).not.toHaveText(last);
    await expect(at).not.toHaveText(/^Page 1 of/);
    await page.keyboard.press("ArrowRight");
    await page.clock.runFor(300);
    await expect(at).toHaveText(last);
    // the one filled button is back to the first page not read
    await back.click({ force: true });
    await expect(page.getByText(/^Page 1 of \d+$/).first()).toBeAttached();
    await expect(levelUp(page)).toHaveCount(0);
    expect(await takes(page)).toEqual([]);
  });
}

for (const mode of ["explorer", "scholar", null] as const) {
  test(`an idea read page by page gives its card, once, ${mode ?? "no mode"}`, async ({
    page,
  }) => {
    await page.clock.install();
    await page.setViewportSize(
      mode === "scholar"
        ? { width: 390, height: 844 }
        : { width: 1280, height: 900 },
    );
    if (mode) await chooseMode(page, mode);
    await page.goto(IDEA);
    await forward(page).first().waitFor();
    await pageThrough(page, 13_000);
    await expect(
      page.getByText("You earned it by reading every page."),
    ).toBeVisible();
    await expect(levelUp(page)).toBeVisible();
    expect(await takes(page)).toEqual(["boaz-notices"]);
    await expect(page.getByText(/take the card/i)).toHaveCount(0);
    // it turns over by itself, and that page is its only celebration
    await page.clock.runFor(2000);
    await expect(
      page.locator(".focus-card").getByLabel("Earned by reading"),
    ).toHaveCount(1);
    await expect(page.getByText("Card collected")).toHaveCount(1);
    // and no toast covers its buttons (a first card brings the saving note)
    await page.clock.runFor(3000);
    await expect(page.getByText("Saved in this browser")).toHaveCount(0);
    // back a page and on again: still the one card
    await page.keyboard.press("ArrowLeft");
    await page.clock.runFor(300);
    await page.keyboard.press("ArrowRight");
    await page.clock.runFor(300);
    await expect(levelUp(page)).toBeVisible();
    expect(await takes(page)).toEqual(["boaz-notices"]);
  });
}

const quiz = JSON.parse(
  readFileSync("content/books/ruth/quizzes/boaz-notices-quiz.json", "utf8"),
) as { questions: { choices: string[]; answer: number }[] };

test("a card left before its page is kept, and its questions raise it later", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.clock.install();
  await page.setViewportSize({ width: 1280, height: 900 });
  await chooseMode(page, "scholar");
  await page.goto(IDEA);
  await forward(page).first().waitFor();
  await pageThrough(page, 13_000);
  await expect(levelUp(page)).toBeVisible();

  // as saved before cards came for reading: every page read, no card
  await page.evaluate(() => {
    const key = "myrtle-progress-2";
    const saved = JSON.parse(localStorage.getItem(key)!);
    saved.takes = [];
    delete saved.seen["card:boaz-notices"];
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.reload();
  await forward(page).first().waitFor();
  await expect.poll(() => takes(page)).toEqual(["boaz-notices"]);
  // no toast over the deck; it waits for the next page
  await page.clock.runFor(3000);
  const toast = page.getByText("Card collected", { exact: true });
  await expect(toast).toHaveCount(0);
  await page.getByRole("link", { name: "Close the idea" }).click();
  await page.waitForURL((url) => !url.pathname.includes("/open/"));
  await page.clock.runFor(3000);
  await expect(toast.first()).toBeVisible();

  // later, from the card: every question right turns its diamond gold
  await page.goto(IDEA);
  await forward(page).first().waitFor();
  await pageThrough(page, 0);
  const mark = (name: string) =>
    page.locator(".focus-card").getByLabel(name, { exact: true });
  await expect(mark("Earned by reading")).toHaveCount(1);
  await expect(levelUp(page)).toHaveText(/answer its 3 questions$/);
  await page.clock.runFor(1000);
  await levelUp(page).click({ force: true });
  for (const q of quiz.questions) {
    await page.clock.runFor(500);
    await page
      .getByRole("button", { name: q.choices[q.answer] })
      .first()
      .click({ force: true });
    await page.clock.runFor(500);
    await page
      .getByRole("button", { name: /^(Next question|See your card)$/ })
      .click({ force: true });
  }
  await page.clock.runFor(1000);
  await expect(page.getByText("Card leveled up")).toBeVisible();
  await expect(mark("Answered")).toHaveCount(1);
  expect(await takes(page)).toEqual(["boaz-notices"]);
});

/**
 * The bar at the top of a key idea's deck fills a page once it is read, not
 * for being passed, as a stop's does; on the part-read last page the two
 * controls at the foot stand on one line.
 */
for (const width of [390, 1280]) {
  test(`an idea's skipped pages are gaps in its bar, ${width}`, async ({
    page,
  }) => {
    await page.clock.install();
    await page.setViewportSize({ width, height: 844 });
    await chooseMode(page, "explorer");
    await page.goto(IDEA);
    await forward(page).first().waitFor();
    await pageThrough(page, 0);
    const status = page.getByText(/^Page \d+ of \d+$/).first();
    const [, at, pages] = /Page (\d+) of (\d+)/
      .exec((await status.textContent()) ?? "")!
      .map(Number);
    expect(at).toBe(pages);
    /** Each segment's fill, 0 or 1: the opening, then a page each. */
    const bar = () =>
      page
        .getByRole("progressbar", { name: "Through the idea" })
        .locator("span.origin-left")
        .evaluateAll((all) =>
          all.map(
            (s) =>
              ((s as HTMLElement).style.transform.match(/[\d.]+/) ?? [])[0],
          ),
        );
    const skimmed = (await bar()).slice(0, pages + 1).map(Number);
    // the opening passed, every page before the last a gap, the last on screen
    expect(skimmed).toEqual([1, ...Array(pages - 1).fill(0), 1]);

    const middle = async (name: RegExp) => {
      const box = (await page.getByRole("button", { name }).boundingBox())!;
      return box.y + box.height / 2;
    };
    const wayBack = /^Back to page 1$/;
    expect(
      Math.abs((await middle(/^Previous page$/)) - (await middle(wayBack))),
    ).toBeLessThanOrEqual(1);

    // read page 1, then on: its bar stays filled, page 2 is on screen
    await page.getByRole("button", { name: wayBack }).click({ force: true });
    await page.clock.runFor(500);
    await page.waitForTimeout(100);
    await page.clock.runFor(13_000);
    await forward(page).first().click({ force: true });
    await page.clock.runFor(300);
    await expect
      .poll(async () => (await bar()).slice(0, pages + 1).map(Number))
      .toEqual([1, 1, 1, ...Array(pages - 2).fill(0)]);
  });
}
