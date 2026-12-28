import { expect, test } from "@playwright/test";

/**
 * While the board carries the reader to the next stop, its two bars cover the
 * page's own bars whole: the header and passport line above, the stop numbers
 * and everything under them below. No medallion is cut by an edge, and all of
 * it is back once the move ends (path-step-transition-settle; Rob,
 * 2026-12-27: "covering both completely").
 */
type Frame = { bare: string[]; cut: string[]; feet: number; scrolled: number };

for (const [w, h] of [
  [1905, 965],
  [390, 844],
] as const) {
  test(`the move's bars cover the header and the stop numbers at ${w}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto("/path/in-the-beginning#stamp");
    const on = page.locator("[data-go-on]").first();
    await expect(on).toBeVisible();
    // Watch every frame of the move, from before it starts.
    await page.evaluate(() => {
      const frames: Frame[] = [];
      (window as unknown as { frames: Frame[] }).frames = frames;
      type Frame = {
        bare: string[];
        cut: string[];
        feet: number;
        scrolled: number;
      };
      const tick = () => {
        requestAnimationFrame(tick);
        const box = (s: string) =>
          document.querySelector(s)?.getBoundingClientRect();
        const top = box('[data-letterbox="top"]');
        const foot = box('[data-letterbox="foot"]');
        const board = document.querySelector<HTMLElement>(
          'section[aria-roledescription="carousel"]',
        );
        if (!top?.height || !foot?.height || !board) return;
        const covered = (r: DOMRect) =>
          r.bottom <= top.bottom + 1 || r.top >= foot.top - 1;
        const bare: string[] = [];
        if (top.top > 0 || top.bottom < board.getBoundingClientRect().top)
          bare.push("header");
        if (foot.bottom < innerHeight) bare.push("foot of the window");
        for (const b of board.querySelectorAll(
          'ol button, [aria-label="Previous stop"], [aria-label="Next stop"]',
        ))
          if (!covered(b.getBoundingClientRect()))
            bare.push(b.getAttribute("aria-label") ?? "a control");
        const cut = [...board.querySelectorAll("ul li")]
          .filter((li) => {
            const r = li.getBoundingClientRect();
            return (
              Number(getComputedStyle(li).opacity) > 0.05 &&
              [top.bottom, foot.top].some((y) => r.top < y && r.bottom > y)
            );
          })
          .map((li) => li.textContent ?? "");
        frames.push({ bare, cut, feet: foot.top, scrolled: scrollY });
      };
      tick();
    });
    await on.click();
    // a turn of the wheel while the deck slides away finds no page to scroll
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(250);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.waitForURL("**/path/flood-and-tower**", { timeout: 60_000 });
    await expect(page.locator("[data-letterbox]")).toHaveCount(0);

    const frames = await page.evaluate(
      () => (window as unknown as { frames: Frame[] }).frames,
    );
    expect(frames.length).toBeGreaterThan(20);
    expect([...new Set(frames.flatMap((f) => f.bare))]).toEqual([]);
    expect([...new Set(frames.flatMap((f) => f.cut))]).toEqual([]);
    expect(frames.every((f) => f.scrolled === 0)).toBe(true);
    // the foot bar never jumps, though the sound button comes on mid-move
    expect(new Set(frames.map((f) => f.feet)).size).toBe(1);

    // Back lands on the board itself, its header and numbers showing.
    await page.goBack();
    await expect(page.getByRole("button", { name: "Next stop" })).toBeVisible();
    await expect(page.locator("[data-letterbox]")).toHaveCount(0);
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
