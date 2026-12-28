import { expect, test, type Page } from "@playwright/test";

/**
 * A picture still loading shows its breathing skeleton in its own frame,
 * never an empty one (dive-picture-loading-frame; DESIGN-BASELINE B1). The
 * picture is held back, the skeleton found filling the frame, then the
 * picture let through: the skeleton goes and the picture is in. One that
 * fails leaves the hatched slot, with no skeleton over it.
 */
const PICTURES = [
  {
    name: "a dive's figure (DiveArtFigure)",
    path: "/deep-dives/moses/the-legacy",
    img: 'img[alt^="Harriet Tubman"]',
    file: "sections-11-inserts-1",
  },
  {
    name: "a sheet's picture (OutsidePicture)",
    path: "/glossary/event-arikamedu",
    img: 'img[alt^="Ruined brick walls"]',
    file: "arikamedu",
  },
];

/** A request for the picture itself, not for a page named like it. */
const isPicture = (url: URL, file: string) =>
  /\/_next\/image|\.webp$/.test(url.pathname) && url.href.includes(file);

/** The skeleton right before a picture: how it shows, and whether it fills the frame. */
function skeleton(page: Page, img: string) {
  return page
    .locator(img)
    .first()
    .evaluate((el) => {
      const sk = el.previousElementSibling as HTMLElement;
      const frame = (el as HTMLElement).offsetParent!.getBoundingClientRect();
      const box = sk.getBoundingClientRect();
      const css = getComputedStyle(sk);
      return {
        is: sk.hasAttribute("data-sk-picture"),
        shown: css.display !== "none",
        breathes: css.animationName === "sk-breathe",
        inked: css.backgroundColor !== "rgba(0, 0, 0, 0)",
        fills:
          frame.height > 40 &&
          Math.abs(box.width - frame.width) < 2 &&
          Math.abs(box.height - frame.height) < 2,
      };
    });
}
const loaded = (page: Page, img: string) =>
  page
    .locator(img)
    .first()
    .evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0);

for (const pic of PICTURES) {
  for (const colorScheme of ["light", "dark"] as const)
    test(`${pic.name}: skeleton, then picture, ${colorScheme}`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      let release = () => {};
      const held = new Promise<void>((r) => (release = r));
      await page.route(
        (url) => isPicture(url, pic.file),
        async (route) => {
          await held;
          await route.continue();
        },
      );
      // the held picture keeps the page's load event waiting
      await page.goto(pic.path, { waitUntil: "domcontentloaded" });
      await page.locator(pic.img).first().scrollIntoViewIfNeeded();
      expect(await skeleton(page, pic.img)).toEqual({
        is: true,
        shown: true,
        breathes: true,
        inked: true,
        fills: true,
      });
      expect(await loaded(page, pic.img)).toBe(false);

      release();
      await expect.poll(() => loaded(page, pic.img)).toBe(true);
      await expect
        .poll(async () => (await skeleton(page, pic.img)).shown)
        .toBe(false);
    });

  test(`${pic.name}: one that fails keeps no skeleton`, async ({ page }) => {
    await page.route(
      (url) => isPicture(url, pic.file),
      (route) => route.abort(),
    );
    await page.goto(pic.path);
    const img = page.locator(pic.img).first();
    await img.scrollIntoViewIfNeeded();
    await expect(img).toHaveAttribute("data-failed", "");
    expect((await skeleton(page, pic.img)).shown).toBe(false);
  });
}
