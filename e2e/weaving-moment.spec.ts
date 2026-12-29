import { expect, test, type Page } from "@playwright/test";

/**
 * A deep dive's weaving comes off its loom before the reader, once
 * (dive-weaving-moment): it lifts when its last sitting is finished and the
 * loom is on the screen, stays 12px inside the screen in every frame, and
 * never plays again; with reduced motion it is simply finished.
 */
const PAGE = "/deep-dives/abraham/the-legacy";
const KEY = "myrtle-progress-2";
/** Abraham's questions by sitting, from its file, so a new one is counted. */
import dive from "../content/deep-dives/abraham.json" with { type: "json" };
const sittings = dive.sittings.map((s) =>
  s.sections.flatMap((id) =>
    dive.sections.find((x) => x.id === id)!.questions.map((q) => q.id),
  ),
);

/** Start with this many sittings finished, one answer in them wrong. */
const finished = (page: Page, n: number) =>
  page.addInitScript(
    ([key, qs]) => {
      if (localStorage.getItem(key as string)) return;
      const at = Date.now() - 60_000;
      const d = new Date(at);
      const two = (x: number) => String(x).padStart(2, "0");
      const day = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
      localStorage.setItem(
        key as string,
        JSON.stringify({
          v: 2,
          mode: { mode: "explorer", at: 1, seq: 1 },
          answers: (qs as string[]).map((q, i) => ({
            quiz: "deep-dive-abraham",
            q,
            dive: "abraham",
            choice: 0,
            correct: i > 0,
            at: at + i,
            day,
          })),
        }),
      );
    },
    [KEY, sittings.slice(0, n).flat()] as const,
  );

const lift = (page: Page) => page.getByRole("dialog", { name: /woven$/ });
const panel = (page: Page) =>
  page.locator('aside[aria-labelledby="dive-finish"]');
const toLoom = (page: Page) =>
  panel(page)
    .locator("[data-weaving]")
    .evaluate((e) => e.scrollIntoView({ block: "center" }));

type Frame = { near: number; drawn: string | null };
/** The least room left at the screen's edges, frame by frame, while it is up. */
const watch = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { frames: Frame[] };
    w.frames = [];
    const note = () => {
      const el = document.querySelector('[role="dialog"] [data-weaving]');
      if (el) {
        const near = [...el.querySelectorAll("rect, circle, path, text")]
          .filter((e) => !e.closest("defs") && !e.closest("[clip-path]"))
          .filter((e) => {
            for (let p: Element | null = e; p && p !== el; p = p.parentElement)
              if (getComputedStyle(p).opacity === "0") return false;
            return true;
          })
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.width || r.height)
          .map((r) =>
            Math.min(
              r.left,
              r.top,
              document.documentElement.clientWidth - r.right,
              innerHeight - r.bottom,
            ),
          );
        w.frames.push({
          near: Math.min(...near),
          drawn: el.getAttribute("data-weaving"),
        });
      }
      requestAnimationFrame(note);
    };
    note();
  });

for (const [width, height] of [
  [390, 844],
  [1280, 900],
] as const)
  test(`the finished weaving comes off the loom once, inside the screen, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await finished(page, sittings.length);
    await page.goto(PAGE);
    await panel(page).waitFor();
    // not while the loom is off the screen
    await page.waitForTimeout(1200);
    await expect(lift(page)).toHaveCount(0);
    await expect(panel(page).locator("[data-weaving]")).toHaveAttribute(
      "data-weaving",
      "loom",
    );
    await watch(page);
    await toLoom(page);
    await expect(lift(page)).toBeVisible();
    await expect(lift(page).getByText("Abraham, woven")).toHaveCSS(
      "opacity",
      "1",
    );
    await page.waitForTimeout(4500);
    await page.keyboard.press("Escape");
    await expect(lift(page)).toHaveCount(0);
    const frames = await page.evaluate(
      () => (window as unknown as { frames: Frame[] }).frames,
    );
    expect(frames[0].drawn).toBe("loom");
    expect(frames.at(-1)!.drawn).toBe("finished");
    expect(Math.min(...frames.map((f) => f.near))).toBeGreaterThanOrEqual(12);
    await expect(panel(page).locator("[data-weaving]")).toHaveAttribute(
      "data-weaving",
      "finished",
    );
    await page.reload();
    await panel(page).waitFor();
    await toLoom(page);
    await page.waitForTimeout(1500);
    await expect(lift(page)).toHaveCount(0);
  });

test("a sitting before the last weaves its band where the loom stands", async ({
  page,
}) => {
  await finished(page, 2);
  await page.goto("/deep-dives/abraham");
  await panel(page).waitFor();
  await toLoom(page);
  const seen = () =>
    page.evaluate(
      (key) =>
        Object.keys(JSON.parse(localStorage.getItem(key)!).seen ?? {}).filter(
          (k) => k.startsWith("weaving:"),
        ),
      KEY,
    );
  await expect.poll(seen).toHaveLength(2);
  await expect(lift(page)).toHaveCount(0);
  await expect(panel(page).locator("[data-band]")).toHaveCount(2);
});

test("with reduced motion the weaving is simply finished", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await finished(page, sittings.length);
  await page.goto(PAGE);
  await toLoom(page);
  await expect(panel(page).locator("[data-weaving]")).toHaveAttribute(
    "data-weaving",
    "finished",
  );
  await page.waitForTimeout(1500);
  await expect(lift(page)).toHaveCount(0);
});
