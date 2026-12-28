import { expect, test } from "@playwright/test";

/** One page of each kind: it opens, has a heading, and throws no errors. */
const PAGES = [
  "/",
  "/bible",
  "/bible/gen/1",
  "/read",
  "/read/genesis",
  "/read/genesis/good-world",
  "/eras",
  "/eras/creation",
  "/four-gospels",
  "/four-gospels/temple",
  "/deep-dives",
  "/deep-dives/abraham",
  "/glossary",
  "/glossary/b",
  "/reference",
  "/glossary/person-aaron",
  "/reference/abba",
  "/paths",
  "/paths/christmas",
  "/path",
  "/atlas",
  "/scenes",
  "/sounds",
  "/sources",
  "/credits",
  "/beyond",
  "/roadmap",
  "/status",
  "/report",
  "/narrators",
  "/journey",
  "/about/how-we-built-this",
];

for (const path of PAGES) {
  test(`opens ${path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const res = await page.goto(path);
    expect(res?.status(), "HTTP status").toBeLessThan(400);
    await expect(page.locator("h1").first()).toBeVisible();
    expect(errors, "uncaught errors in the page").toEqual([]);
  });
}

test("unknown page shows the not-found page", async ({ page }) => {
  const res = await page.goto("/bible/genesis/2");
  expect(res?.status()).toBe(404);
});
