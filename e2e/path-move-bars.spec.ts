import { expect, test } from "@playwright/test";

/**
 * On the move to the next stop two slim bars grow in from the window's edges
 * as the deck slides down, one motion with it, and stay full while the board
 * travels. The board fills the window, so none of the page's own rows show
 * beside them, and no medallion is cut by an edge (path-step-transition-settle;
 * Rob, 2026-12-28: "the lightbox should grow to cover").
 */
type Frame = {
  /** Bar heights as shares of the window, and how far down the deck is. */
  top: number;
  foot: number;
  deck: number | null;
  board: boolean;
  bare: string[];
  cut: string[];
  scrolled: number;
};

const EDEN = ["in-the-beginning", "flood-and-tower"] as const;
/** The fullest cloud: seven around the stop. */
const SEA = ["a-road-through-the-sea", "at-sinai"] as const;

for (const [w, h, [from, to]] of [
  [1905, 965, EDEN],
  [1280, 800, EDEN],
  [390, 844, EDEN],
  // the shortest window that still shows the move, wide and narrow
  [768, 512, SEA],
  [320, 568, SEA],
] as const) {
  test(`the move's bars grow in with the deck, the page's rows away, at ${w}x${h}`, async ({
    page,
    browser,
  }) => {
    // Another reader makes the move first, so the server has its pictures
    // resized: a cold one can take longer than the deck waits for them
    // (PICTURES_MS in path-journey.tsx), and this reader still fetches every one.
    const other = await browser.newPage({ viewport: { width: w, height: h } });
    await other.goto(`/path/${from}#stamp`);
    await other.locator("[data-go-on]").first().click();
    await other.waitForURL(`**/path/${to}**`, { timeout: 60_000 });
    await other.waitForLoadState("networkidle");
    await other.close();
    await page.setViewportSize({ width: w, height: h });
    await page.goto(`/path/${from}#stamp`);
    const on = page.locator("[data-go-on]").first();
    await expect(on).toBeVisible();
    // Watch every frame of the move, from before it starts.
    await page.evaluate((to) => {
      const frames: Frame[] = [];
      Object.assign(window, { frames, blank: [], pops: 0 });
      const tick = () => {
        requestAnimationFrame(tick);
        // a page the router keeps aside is still in the document, hidden
        const box = (s: string) =>
          [...document.querySelectorAll(s)]
            .find((e) => getComputedStyle(e).display !== "none")
            ?.getBoundingClientRect();
        const seen = (s: string) =>
          [...document.querySelectorAll<HTMLElement>(s)].filter((e) =>
            e.checkVisibility({ opacityProperty: true }),
          );
        const whole = (e: Element) => {
          const r = e.getBoundingClientRect();
          return r.top <= 0 && r.bottom >= innerHeight && r.width >= innerWidth;
        };
        const deckAt = seen("main .focus-card")[0]?.getBoundingClientRect();
        const w = window as unknown as { blank: string[]; pops: number };
        if (
          !seen("[data-held], [data-moving]").some(whole) &&
          !(deckAt && deckAt.bottom <= innerHeight + 1 && deckAt.top < 100)
        )
          w.blank.push(`${Math.round(performance.now())} ${location.pathname}`);
        const top = box('[data-letterbox="top"]');
        const foot = box('[data-letterbox="foot"]');
        if (!top || !foot) {
          // gone for a frame between the deck and the board: a flash. Once
          // the next stop is up they are gone for good.
          if (frames.length > 3 && !location.pathname.endsWith(to))
            frames.push({
              top: 0,
              foot: 0,
              deck: null,
              board: false,
              bare: ["the bars missing"],
              cut: [],
              scrolled: scrollY,
            });
          return;
        }
        const board = document.querySelector<HTMLElement>("[data-moving]");
        const deck = box("[data-held] .focus-card");
        // the deck is still sliding off: all it uncovers is already drawn
        if (board && deck)
          w.pops += [...board.querySelectorAll("img")].filter((img) => {
            const r = img.getBoundingClientRect();
            const on =
              r.bottom > 0 &&
              r.right > 0 &&
              r.top < innerHeight &&
              r.left < innerWidth;
            return on && !(img.complete && img.naturalWidth);
          }).length;
        const bare: string[] = [];
        const cut: string[] = [];
        if (top.top !== 0 || Math.abs(foot.bottom - innerHeight) > 0.5)
          bare.push("an edge of the window");
        if (board?.checkVisibility()) {
          const r = board.getBoundingClientRect();
          if (r.top > 0 || r.left > 0 || r.right < innerWidth)
            bare.push("beside the board");
          if (r.bottom < innerHeight) bare.push("under the board");
          const rows = [
            ...board.parentElement!.querySelectorAll(
              ":scope > :not([data-moving]) :is(a, button, h1)",
            ),
            ...board.querySelectorAll(
              'ol button, [aria-label="Previous step"], [aria-label="Next step"]',
            ),
            ...document.querySelectorAll("[data-sound-pill]"),
          ];
          for (const b of rows)
            if (b.checkVisibility({ visibilityProperty: true }))
              bare.push(b.getAttribute("aria-label") ?? b.textContent ?? "row");
          // the stop's card, settled before the travel
          const card = board.querySelector('[aria-live="polite"]:not([inert])');
          const c = card?.firstElementChild?.getBoundingClientRect();
          if (c && frames.filter((f) => f.board).length < 10)
            if (c.bottom > foot.top || c.top < top.bottom)
              cut.push("the stop's card");
          const m = board
            .querySelector('button[aria-current="step"]:not(ol button)')!
            .getBoundingClientRect();
          for (const li of board.querySelectorAll("ul li")) {
            const l = li.getBoundingClientRect();
            if (
              Number(getComputedStyle(li).opacity) > 0.05 &&
              [top.bottom, foot.top].some((y) => l.top < y && l.bottom > y)
            )
              cut.push(li.textContent ?? "");
            // nor does one lie over the stop's own medallion
            const o = li
              .querySelector(".rounded-full")!
              .getBoundingClientRect();
            const apart = Math.hypot(
              o.x + o.width / 2 - m.x - m.width / 2,
              o.y + o.height / 2 - m.y - m.height / 2,
            );
            if (
              frames.filter((f) => f.board).length < 10 &&
              apart < (o.width + m.width) / 2 - 1
            )
              cut.push(`${li.textContent} over the medallion`);
          }
        }
        frames.push({
          top: top.height / innerHeight,
          foot: foot.height / innerHeight,
          deck: deck ? deck.top / innerHeight : null,
          board: !!board,
          bare,
          cut,
          scrolled: scrollY,
        });
      };
      tick();
    }, to);
    await on.click();
    // a turn of the wheel while the deck slides away finds no page to scroll
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(250);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.waitForURL(`**/path/${to}**`, { timeout: 60_000 });
    await expect(page.locator("[data-letterbox]")).toHaveCount(0);

    const frames = await page.evaluate(
      () => (window as unknown as { frames: Frame[] }).frames,
    );
    expect(frames.length).toBeGreaterThan(20);
    expect([...new Set(frames.flatMap((f) => f.bare))]).toEqual([]);
    expect([...new Set(frames.flatMap((f) => f.cut))]).toEqual([]);
    expect(frames.every((f) => f.scrolled === 0)).toBe(true);
    // never a frame without a deck or the board filling the window, and the
    // board's pictures in before the deck uncovers them
    // (path-transition-pop-ins; Rob: "nothing is on the step view, then it
    // all pops in")
    const { blank, pops } = await page.evaluate(() => {
      const w = window as unknown as { blank: string[]; pops: number };
      return { blank: w.blank, pops: w.pops };
    });
    expect(blank).toEqual([]);
    expect(pops).toBe(0);
    await expect(page.locator("[data-held]")).toHaveCount(0);
    expect(frames.some((f) => f.deck !== null)).toBe(true);
    // from nothing to full with the deck, never a step back, and full (about
    // a tenth of the window) once the deck is off the board
    expect(frames[0].top).toBeLessThan(0.03);
    for (const side of ["top", "foot"] as const) {
      const sizes = frames.map((f) => f[side]);
      expect(sizes.every((x, i) => !i || x >= sizes[i - 1] - 0.001)).toBe(true);
      expect(Math.max(...sizes)).toBeLessThanOrEqual(0.1);
      const full = frames
        .filter((f) => f.board && f.deck === null)
        .map((f) => f[side]);
      expect(full.length).toBeGreaterThan(10);
      expect(Math.min(...full)).toBeGreaterThan(0.085);
    }
    // the bar's edge stays above the deck's as both move
    for (const f of frames)
      if (f.deck !== null) expect(f.deck).toBeGreaterThanOrEqual(f.top - 0.005);

    // Back lands on the board itself, its header and numbers showing.
    await page.goBack();
    await expect(page.getByRole("button", { name: "Next step" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("[data-letterbox]")).toHaveCount(0);
    await expect(page.locator("[data-moving]")).toHaveCount(0);
  });
}

test("a phone on its side has no room for the move: no board between", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/path/in-the-beginning#stamp");
  const on = page.locator("[data-go-on]").first();
  await expect(on).toBeVisible();
  await page.evaluate(() => {
    const w = window as unknown as { barred: number };
    w.barred = 0;
    const tick = () => {
      if (document.querySelector("[data-letterbox]")) w.barred++;
      requestAnimationFrame(tick);
    };
    tick();
  });
  await on.click();
  await page.waitForURL("**/path/flood-and-tower**", { timeout: 60_000 });
  expect(
    await page.evaluate(() => (window as unknown as { barred: number }).barred),
  ).toBe(0);
});
