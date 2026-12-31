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
 * deck"). Next on the last page is always a plain Next. With pages skipped it
 * opens a slide that names them (idea-skipped-pages-end-slide, Rob: "it should
 * be a terminator slide instead of a button that normally moves forward
 * sending them back"); with every page read it opens the slide with the two
 * ways on, and the card's celebration plays over that, once
 * (idea-deck-end-buttons-in-slide).
 */
const IDEA = "/read/ruth/open/boaz-notices";
const NEXT_IDEA = /^Next idea/;
const forward = (page: Page) =>
  page.getByRole("button", {
    name: /^(Start reading|Next)$/,
  });
const nav = (page: Page) =>
  page.getByRole("navigation", { name: "Move through" });
const fork = (page: Page) => page.locator("[data-deck-fork]");
const skippedSlide = (page: Page) => page.locator("[data-pages-left]");
const levelUp = (page: Page) => fork(page).locator('[data-choice="questions"]');
const onward = (page: Page) => fork(page).locator('[data-choice="onward"]');
const celebration = (page: Page) =>
  page.getByRole("dialog", { name: "You earned the card" });
const atPage = (page: Page) => page.getByText(/^Page \d+ of \d+$/).first();
const pageNo = async (page: Page) =>
  /Page (\d+) of (\d+)/
    .exec((await atPage(page).textContent()) ?? "")!
    .slice(1)
    .map(Number);
const takes = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    (
      JSON.parse(localStorage.getItem("myrtle-progress-2") ?? "{}").takes ?? []
    ).map((t: { idea: string }) => t.idea),
  );

/** Stay on the page long enough to read it. */
async function dwell(page: Page) {
  await page.clock.runFor(500);
  await page.waitForTimeout(100);
  await page.clock.runFor(13_000);
}
async function next(page: Page) {
  await forward(page).first().click({ force: true });
  await page.clock.runFor(300);
}
/** From the opening past the last page; `read` says which pages (from 1) are
 * stayed on. */
async function pageThrough(page: Page, read: (n: number) => boolean) {
  for (let n = 0; n < 20; n++) {
    if (!(await forward(page).count())) return;
    if (n > 0 && read(n)) await dwell(page);
    await next(page);
  }
}
/** The celebration comes up over the slide; closed, the slide is live. */
async function closeCelebration(page: Page) {
  await page.clock.runFor(500);
  await expect(celebration(page)).toBeVisible();
  await page.clock.runFor(2500);
  await page
    .getByRole("button", { name: "Put the card in your deck" })
    .click({ force: true });
  await page.clock.runFor(1000);
  await expect(celebration(page)).toHaveCount(0);
}
async function open(page: Page, mode: "explorer" | "scholar" | null) {
  if (mode) await chooseMode(page, mode);
  await page.goto(IDEA);
  await forward(page).first().waitFor();
}

for (const mode of ["explorer", "scholar"] as const) {
  test(`an idea paged through at speed ends on what was skipped, ${mode}, 390`, async ({
    page,
  }) => {
    await page.clock.install();
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, mode);
    await pageThrough(page, () => false);
    const slide = skippedSlide(page);
    await expect(slide).toContainText(/You have read 1 of \d+ pages\./);
    await expect(fork(page)).toHaveCount(0);
    await expect(celebration(page)).toHaveCount(0);
    // its heading has the focus, and three rows show until the rest are asked
    await expect(slide.getByRole("heading", { level: 2 })).toBeFocused();
    await expect(slide.getByRole("listitem")).toHaveCount(3);
    await slide.getByRole("button", { name: /^Show \d+ more$/ }).click();
    expect(await slide.getByRole("listitem").count()).toBeGreaterThan(3);
    await expect(slide.getByRole("link", { name: NEXT_IDEA })).toBeVisible();
    // the way back is in the slide, its arrow pointing left; the foot has
    // only Previous page, and the forward key does nothing
    const back = slide.getByRole("button", { name: "Go back to page 1" });
    await arrowLeads(back);
    await expect(nav(page).getByRole("button")).toHaveText(["Previous page"]);
    await page.keyboard.press("ArrowRight");
    await page.clock.runFor(300);
    await expect(slide).toBeVisible();
    await back.click({ force: true });
    await expect(page.getByText(/^Page 1 of \d+$/).first()).toBeAttached();
    expect(await takes(page)).toEqual([]);
  });
}

test("the skipped pages, once read, lead straight to the card", async ({
  page,
}) => {
  await page.clock.install();
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, "explorer");
  await pageThrough(page, (n) => n !== 2 && n !== 4);
  const slide = skippedSlide(page);
  await expect(slide.getByRole("listitem")).toHaveCount(2);
  await slide.getByRole("button", { name: "Go back to page 2" }).click({
    force: true,
  });
  await page.clock.runFor(300);
  expect((await pageNo(page))[0]).toBe(2);
  await dwell(page);
  // page 3 is read already, so it isn't shown again
  await next(page);
  expect((await pageNo(page))[0]).toBe(4);
  await dwell(page);
  await next(page);
  await expect(fork(page)).toBeVisible();
  await closeCelebration(page);
  expect(await takes(page)).toEqual(["boaz-notices"]);
});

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
    await open(page, mode);
    await pageThrough(page, () => true);

    // the slide is there first, its two ways on drawn, and answers nothing
    // until the celebration over it is closed
    await expect(levelUp(page)).toBeVisible();
    await expect(onward(page)).toBeVisible();
    expect(await takes(page)).toEqual(["boaz-notices"]);
    const inert = () =>
      levelUp(page).evaluate((b) => b.closest("[inert]") !== null);
    expect(await inert()).toBe(true);
    await page.keyboard.press("ArrowLeft");
    await expect(levelUp(page)).toBeVisible();
    await page.clock.runFor(500);
    await expect(celebration(page)).toBeVisible();
    await expect(celebration(page)).toBeFocused();
    await page.clock.runFor(2500);
    const placed = async () => [
      await levelUp(page).boundingBox(),
      await onward(page).boundingBox(),
    ];
    // the slide's own entrance runs in real time: let it end, then nothing
    // may move
    await fork(page).evaluate(async (el) => {
      const running: Animation[] = [];
      for (let e: Element | null = el; e; e = e.parentElement)
        running.push(...e.getAnimations());
      await Promise.all(running.map((a) => a.finished.catch(() => {})));
    });
    const before = await placed();
    await expect(celebration(page).getByLabel("Earned by reading")).toHaveCount(
      1,
    );
    await page
      .getByRole("button", { name: "Put the card in your deck" })
      .click({ force: true });
    await page.clock.runFor(1000);
    await expect(celebration(page)).toHaveCount(0);
    expect(await inert()).toBe(false);
    expect(await placed()).toEqual(before);
    await expect(
      page.getByRole("heading", { name: "Where next?" }),
    ).toBeFocused();

    // the foot has only the way back, and the forward key does nothing
    await expect(nav(page).getByRole("button")).toHaveText(["Previous page"]);
    await page.keyboard.press("ArrowRight");
    await page.clock.runFor(300);
    await expect(fork(page)).toBeVisible();
    // no toast follows (a first card brings the saving note)
    await page.clock.runFor(3000);
    await expect(page.getByText("Saved in this browser")).toHaveCount(0);
    await expect(page.getByText("Card collected", { exact: true })).toHaveCount(
      0,
    );

    // back a page and on again: the two ways on, no second celebration
    await page.keyboard.press("ArrowLeft");
    await page.clock.runFor(300);
    await next(page);
    await page.clock.runFor(1500);
    await expect(levelUp(page)).toBeVisible();
    await expect(celebration(page)).toHaveCount(0);
    expect(await inert()).toBe(false);
    expect(await takes(page)).toEqual(["boaz-notices"]);

    // one filled button, its questions; the next idea a quiet link, named
    // whole, straight under it
    const [first, second] = await placed();
    expect(second!.y).toBeGreaterThan(first!.y + first!.height);
    await expect(fork(page).locator("img[src*='/art/']")).toHaveCount(0);
    await expect(onward(page)).toContainText("Next idea");
    const to = (await onward(page).getAttribute("href"))!;
    expect(to).toMatch(/^\/read\/ruth\/open\//);
    await onward(page).click({ force: true });
    await page.waitForURL((url) => url.pathname === to);
  });
}

test("a book's last idea leads back to the book", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() =>
    localStorage.setItem(
      "myrtle-progress-2",
      JSON.stringify({
        v: 2,
        takes: [
          {
            idea: "line-to-david",
            at: 1,
            day: "2026-12-01",
            seq: 1,
          },
        ],
        seen: { "card:line-to-david": 1 },
      }),
    ),
  );
  await page.goto("/read/ruth/open/line-to-david#sources");
  await forward(page).first().click();
  await expect(onward(page)).toContainText("Back to Ruth");
  await expect(onward(page)).toHaveAttribute("href", /^\/read\/ruth#idea-/);
  await expect(celebration(page)).toHaveCount(0);
});

const quiz = JSON.parse(
  readFileSync("content/books/ruth/quizzes/boaz-notices-quiz.json", "utf8"),
) as { questions: { choices: string[]; answer: number }[] };

test("a card had before its celebration is given once, and its questions raise it", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.clock.install();
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, "scholar");
  await pageThrough(page, () => true);
  await closeCelebration(page);

  // as saved before cards came for reading: every page read, no card
  await page.evaluate(() => {
    const key = "myrtle-progress-2";
    const saved = JSON.parse(localStorage.getItem(key)!);
    saved.takes = [];
    delete saved.seen["card:boaz-notices"];
    localStorage.setItem(key, JSON.stringify(saved));
    localStorage.removeItem("myrtle:cards-celebrated");
  });
  await page.reload();
  await forward(page).first().waitFor();
  await expect.poll(() => takes(page)).toEqual(["boaz-notices"]);
  // no toast over the deck; it waits for the next page
  await page.clock.runFor(3000);
  const toast = page.getByText("Card collected", { exact: true });
  await expect(toast).toHaveCount(0);

  // on to the end: its celebration, then every question right turns its
  // diamond gold, with no second celebration
  await pageThrough(page, () => false);
  await closeCelebration(page);
  await expect(levelUp(page)).toContainText("3 questions");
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
  await page.clock.runFor(1500);
  await expect(page.getByText("Card leveled up")).toBeVisible();
  await expect(celebration(page)).toHaveCount(0);
  await expect(
    page.locator(".focus-card").getByLabel("Answered", { exact: true }),
  ).toHaveCount(1);
  // one filled way on, the next idea named above it
  await expect(page.locator(".focus-card")).toContainText(/Next is “.+[.?!]”/);
  await expect(page.locator('[data-choice="onward"]')).toHaveText(
    "Read the next idea",
  );
  expect(await takes(page)).toEqual(["boaz-notices"]);
});

test("a card celebrated on a Path is not celebrated again in its deck", async ({
  page,
}) => {
  await page.clock.install();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() =>
    localStorage.setItem("myrtle:cards-celebrated", '["boaz-notices"]'),
  );
  await open(page, "explorer");
  await pageThrough(page, () => true);
  await expect(levelUp(page)).toBeVisible();
  await page.clock.runFor(3000);
  await expect(celebration(page)).toHaveCount(0);
  await expect(page.getByText("Card collected", { exact: true })).toHaveCount(
    0,
  );
});

test("moving straight on past a card celebrated on a Path leaves no toast", async ({
  page,
}) => {
  await page.clock.install();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() =>
    localStorage.setItem("myrtle:cards-celebrated", '["boaz-notices"]'),
  );
  await open(page, "explorer");
  // the last page of 8 is left before it counts as read
  await pageThrough(page, (n) => n < 8);
  await expect(levelUp(page)).toBeVisible();
  await expect.poll(() => seen(page)).toContain("card:boaz-notices");
});

test("a reload during the celebration leaves no toast behind", async ({
  page,
}) => {
  await page.clock.install();
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, "explorer");
  await pageThrough(page, () => true);
  await page.clock.runFor(500);
  await expect(celebration(page)).toBeVisible();
  await page.reload();
  await expect.poll(() => seen(page)).toContain("card:boaz-notices");
});

test("reduced motion shows the celebration at rest", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "explorer");
  await pageThrough(page, () => true);
  await page.clock.runFor(100);
  // whole from the first, its words up, and gone at one tap
  await expect(
    celebration(page).getByText("You earned the card"),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Put the card in your deck" })
    .click({ force: true });
  await expect(celebration(page)).toHaveCount(0);
  await expect(levelUp(page)).toBeVisible();
});

/**
 * The bar at the top of a key idea's deck fills a page once it is read, not
 * for being passed, as a stop's does.
 */
for (const width of [390, 1280]) {
  test(`an idea's skipped pages are gaps in its bar, ${width}`, async ({
    page,
  }) => {
    await page.clock.install();
    await page.setViewportSize({ width, height: 844 });
    await open(page, "explorer");
    await next(page);
    const [, pages] = await pageNo(page);
    for (let n = 1; n < pages; n++) await next(page);
    expect(await pageNo(page)).toEqual([pages, pages]);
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

    // read page 1, then on: its bar stays filled, page 2 is on screen
    await next(page);
    await page
      .getByRole("button", { name: "Go back to page 1" })
      .click({ force: true });
    await dwell(page);
    await next(page);
    // the last page was left forward, which reads it
    await expect
      .poll(async () => (await bar()).slice(0, pages + 1).map(Number))
      .toEqual([1, 1, 1, ...Array(pages - 3).fill(0), 1]);
  });
}
