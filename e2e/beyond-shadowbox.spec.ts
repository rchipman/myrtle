import { expect, test, type Page } from "@playwright/test";

/**
 * The room a reader looks around in (beyond-room-sample): a drag moves the
 * room and opens nothing, a tap opens the thing tapped, and the keyboard
 * reaches everything. The page is dev only, so a build of main has no room to
 * test.
 */
const ROOM = "/beyond/rooms/rented-house";

test.beforeEach(async ({ page }) => {
  const res = await page.goto(ROOM);
  test.skip(res?.status() === 404, "the room is not in this build");
  await expect(stage(page)).toBeVisible();
  // The layers are measured once the page is live.
  await expect(page.getByRole("button", { name: "Look left" })).toBeVisible();
  await expect.poll(() => at(page)).toBe(0);
});

const stage = (page: Page) => page.locator("[data-shadowbox]");
const opened = (page: Page) => page.locator("dialog[open]");
const thing = (page: Page, name: string) =>
  stage(page).getByRole("button", { name });
/** How far the things in the room have moved, in px. */
const at = (page: Page) =>
  stage(page)
    .getByRole("list", { name: "In this room" })
    .evaluate((el) => {
      const t = getComputedStyle(el).transform;
      return t === "none" ? NaN : Math.round(new DOMMatrix(t).m41);
    });

test("a drag that starts on a thing looks around and opens nothing", async ({
  page,
}) => {
  await stage(page).scrollIntoViewIfNeeded();
  const box = (await thing(page, "The soldier and the chain").boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 120, y, { steps: 8 });
  await page.mouse.up();
  expect(await at(page)).toBeLessThan(-60);
  await expect(opened(page)).toHaveCount(0);
  // And the next plain tap still opens.
  await thing(page, "The door, and who came").click();
  await expect(opened(page)).toContainText("Prisca");
});

test("a press that wobbles a little is still a tap", async ({ page }) => {
  await stage(page).scrollIntoViewIfNeeded();
  const box = (await thing(page, "The soldier and the chain").boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 4, y + 2);
  await page.mouse.up();
  await expect(opened(page)).toContainText("A soldier on the other end");
});

test("a press let go outside the room doesn't leave it dragging", async ({
  page,
}) => {
  await stage(page).scrollIntoViewIfNeeded();
  const box = (await stage(page).boundingBox())!;
  const x = box.x + box.width / 2;
  await page.mouse.move(x, box.y + 3);
  await page.mouse.down();
  await page.mouse.move(x, box.y - 20);
  await page.mouse.up();
  await page.mouse.move(x - 150, box.y + 40, { steps: 6 });
  expect(await at(page)).toBe(0);
});

test("a press that left the room is over, even if the next one starts outside", async ({
  page,
}) => {
  await stage(page).scrollIntoViewIfNeeded();
  const box = (await stage(page).boundingBox())!;
  const x = box.x + box.width / 2;
  await page.mouse.move(x, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(x, box.y - 20);
  await page.mouse.up();
  // A new press above the room, dragged through it, never touched it.
  await page.mouse.down();
  await page.mouse.move(x - 5, box.y + 40, { steps: 3 });
  await page.mouse.move(x - 200, box.y + 60, { steps: 6 });
  expect(await at(page)).toBe(0);
  await page.mouse.up();
});

test("Escape closes a name's card first, then the sheet", async ({ page }) => {
  await thing(page, "The soldier and the chain").click();
  const card = opened(page).locator(".then-now-pop");
  const name = opened(page).locator("button[popovertarget]").first();
  await expect(async () => {
    await page.keyboard.press("Tab");
    await expect(name).toBeFocused({ timeout: 100 });
  }).toPass();
  await expect(card).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card).toHaveCount(0);
  await expect(opened(page)).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(opened(page)).toHaveCount(0);
});

test("a link in a sheet leaves no sheet over the next page, or on the way back", async ({
  page,
}) => {
  await thing(page, "The soldier and the chain").click();
  await opened(page).locator("button[popovertarget]").first().click();
  await page.locator(':popover-open a[href^="/"]').first().click();
  await expect(page).toHaveURL(/\/glossary\//);
  await expect(page.locator("dialog:modal")).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`${ROOM}$`));
  await expect(stage(page)).toBeVisible();
  await expect(opened(page)).toHaveCount(0);
  await expect(page.locator(":popover-open")).toHaveCount(0);
});

test("a name's card shows above the open sheet", async ({ page }) => {
  await thing(page, "The soldier and the chain").click();
  const name = opened(page).locator("button[popovertarget]").first();
  await name.scrollIntoViewIfNeeded();
  await name.hover();
  const card = opened(page).locator(".then-now-pop");
  await expect(card).toBeVisible();
  // On top of the sheet, not behind it.
  expect(
    await card.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(
        r.left + r.width / 2,
        r.top + r.height / 2,
      );
      return el.contains(top);
    }),
  ).toBe(true);
});

test("Tab reaches each thing and turns the room to it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await stage(page).focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => at(page)).toBeLessThan(-60);
  for (const name of [
    "Back to the floor plan",
    "The soldier and the chain",
    "The door, and who came",
    "The guests with a question",
  ]) {
    await page.keyboard.press("Tab");
    const it = stage(page).getByRole(
      name.startsWith("Back") ? "link" : "button",
      { name },
    );
    await expect(it).toBeFocused();
    await expect(it).toBeInViewport({ ratio: 0.6 });
  }
  await page.keyboard.press("Enter");
  await expect(opened(page)).toContainText("What is this sect?");
  await page.keyboard.press("Escape");
  await expect(opened(page)).toHaveCount(0);
  await expect(thing(page, "The guests with a question")).toBeFocused();
});

test("with reduced motion the layers don't slide past each other", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Look right" }).click();
  await expect.poll(() => at(page)).toBeLessThan(0);
  const moved = await stage(page)
    .locator("[data-layer]")
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).transform));
  expect(new Set(moved).size).toBe(1);
});

test("the list opens the same things, and the way out works", async ({
  page,
}) => {
  await page.getByRole("button", { name: "See it as a list" }).click();
  await page.getByRole("button", { name: /The door, and who came/ }).click();
  await expect(opened(page)).toContainText("The people at the door");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Back to the room" }).click();
  await stage(page)
    .getByRole("link", { name: "Back to the floor plan" })
    .click();
  await expect(page).toHaveURL(/\/beyond\/rooms$/);
});

test("with AI art off the room is its list, and a thing still opens", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("myrtle-prefs", JSON.stringify({ aiArt: "off" })),
  );
  await page.reload();
  await expect(stage(page)).toHaveCount(0);
  await page.getByRole("button", { name: /The door, and who came/ }).click();
  await expect(opened(page)).toContainText("The people at the door");
});
