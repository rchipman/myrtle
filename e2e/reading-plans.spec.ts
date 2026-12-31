import { expect, test, type Page } from "@playwright/test";

/**
 * Reading plans on My Journey (reading-plans-page). With accounts off nothing
 * about plans shows. The rest needs a dev server with accounts on
 * (scripts/dev/supabase-standin.ts has the commands) and ACCOUNTS_STANDIN=1.
 */
const ON = process.env.ACCOUNTS_STANDIN === "1";
const panel = (page: Page) => page.locator("#plan");

test("accounts off: no plans anywhere on My Journey", async ({ page }) => {
  test.skip(
    ON || Boolean(process.env.ACCOUNTS_E2E),
    "this server has accounts on",
  );
  await page.goto("/journey#plan-nt");
  await expect(
    page.getByRole("navigation", { name: "Your journey" }),
  ).toBeVisible();
  await expect(panel(page)).toHaveCount(0);
  await expect(page.getByText("Read to a plan")).toHaveCount(0);
});

test("site storage blocked: My Journey still opens", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    }),
  );
  await page.goto("/journey");
  await expect(
    page.getByRole("navigation", { name: "Your journey" }),
  ).toBeVisible();
});

test("accounts off: a plan's review state still shows it", async ({ page }) => {
  await page.goto("/tfl/state?preset=plan-today&to=/journey");
  await page.waitForURL("**/journey");
  await expect(panel(page).getByRole("link", { name: /^Read / })).toBeVisible();
  await page.getByRole("button", { name: "Back to my own reading" }).click();
  await expect(
    page.getByRole("navigation", { name: "Your journey" }),
  ).toBeVisible();
  if (!ON && !process.env.ACCOUNTS_E2E)
    await expect(panel(page)).toHaveCount(0);
});

test.describe("accounts on", () => {
  test.skip(!ON, "ACCOUNTS_STANDIN is not set");

  test("the New Testament in a month, a day read, then the next day", async ({
    page,
  }) => {
    test.setTimeout(300_000);
    await page.clock.install({ time: new Date("2027-01-04T09:00:00") });
    await page.goto("/journey");
    await panel(page)
      .getByRole("link", { name: /The New Testament/ })
      .click();
    await expect(
      panel(page).getByRole("heading", { name: "The New Testament" }),
    ).toBeFocused();
    // the browser's Back goes to the list
    await page.goBack();
    await expect(
      panel(page).getByRole("heading", { name: "Read to a plan" }),
    ).toBeVisible();
    await page.goForward();
    await expect(panel(page)).toContainText("to 2 February");
    await panel(page).getByRole("button", { name: "Start plan" }).click();
    await expect(panel(page)).toContainText("Today, day 1 of 30");
    expect(new URL(page.url()).hash).toBe("");
    const first = await panel(page).getByRole("heading").innerText();
    expect(first).toMatch(/^Matthew 1 to \d+$/);

    // read each of the day's chapters to its end: nothing else is pressed
    const last = Number(first.match(/\d+$/)![0]);
    for (let n = 1; n <= last; n++) {
      await panel(page)
        .getByRole("link", { name: `Read Matthew ${n}`, exact: true })
        .click();
      await page.waitForURL(`**/bible/matt/${n}`);
      await readToEnd(page, n);
      await page.goto("/journey");
      await expect(panel(page)).toContainText(`${n} of 260 chapters read`);
    }
    await expect(panel(page)).toContainText("Today’s reading is done.");

    await page.clock.setFixedTime(new Date("2027-01-05T09:00:00"));
    await page.goto("/journey");
    await expect(panel(page)).toContainText("Today, day 2 of 30");
    await expect(
      panel(page).getByRole("link", { name: `Read Matthew ${last + 1}` }),
    ).toBeVisible();
  });

  for (const [start, first] of [
    ["bible", /^Genesis 1/],
    ["paths", /step/],
    ["ideas", /key ideas/],
  ] as const)
    test(`${start} starts`, async ({ page }) => {
      await page.goto(`/journey#plan-${start}`);
      await panel(page).getByRole("button", { name: "Start plan" }).click();
      await expect(panel(page)).toContainText("Today, day 1 of");
      await expect(panel(page).getByRole("heading")).toHaveText(first);
      // it is kept
      await page.reload();
      await expect(panel(page)).toContainText("Today, day 1 of");
    });

  test("a plan that can't load says so, and tries again", async ({ page }) => {
    await page.route("**/api/journey/plans", (r) => r.fulfill({ status: 503 }));
    await page.goto("/journey#plan-nt");
    await expect(panel(page)).toContainText("Your reading plan didn’t load");
    await page.unroute("**/api/journey/plans");
    await panel(page).getByRole("button", { name: "Try again" }).click();
    await expect(
      panel(page).getByRole("button", { name: "Start plan" }),
    ).toBeVisible();
  });

  test("read to its end, it is over and another is offered", async ({
    page,
  }) => {
    await page.goto("/journey#plan-own");
    await panel(page).getByText("Book", { exact: true }).first().click();
    await panel(page).getByRole("combobox").selectOption("jude");
    await panel(page).getByRole("button", { name: "Start plan" }).click();
    await expect(panel(page).getByRole("heading")).toHaveText("Jude");
    await panel(page).getByRole("link", { name: "Read Jude" }).click();
    await page.waitForURL("**/bible/jude/1");
    await page
      .getByRole("button", { name: /mark .*read/i })
      .first()
      .click();
    await page.goto("/journey");
    await expect(panel(page)).toContainText("You have finished Jude.");
    await page.reload();
    await expect(panel(page)).toContainText("You have finished Jude.");
  });

  test("their own: a book, and paths in the order picked", async ({ page }) => {
    await page.goto("/journey#plan-own");
    const start = panel(page).getByRole("button", { name: "Start plan" });
    await panel(page).getByText("Paths", { exact: true }).click();
    await start.click();
    await expect(panel(page).getByRole("alert")).toContainText(
      "Pick at least one path",
    );
    await panel(page).getByRole("checkbox").nth(1).check();
    await panel(page).getByRole("checkbox").nth(0).check();
    await expect(panel(page).getByRole("alert")).toHaveCount(0);
    await panel(page).getByText("Book", { exact: true }).first().click();
    await panel(page).getByRole("combobox").selectOption("ruth");
    await start.click();
    await expect(panel(page).getByRole("heading")).toHaveText(/^Ruth 1/);
  });
});

/** Scrolls down the chapter a part at a time, as a reader does, until it counts. */
async function readToEnd(page: Page, chapter: number) {
  await page.getByText("End of the chapter").waitFor();
  let y = 0;
  await expect
    .poll(
      async () => {
        y += 300;
        await page.evaluate((to) => window.scrollTo(0, to), y);
        await page.mouse.move(300, 300 + (y % 200));
        // let the page see where it is before the minutes pass
        await page.waitForTimeout(80);
        await page.clock.runFor(20_000);
        return page.evaluate(
          (n) =>
            Object.values(localStorage).some((v) => {
              try {
                return JSON.parse(v).chapters?.some(
                  (c: { book: string; chapter: number; read?: boolean }) =>
                    c.book === "matthew" && c.chapter === n && c.read,
                );
              } catch {
                return false;
              }
            }),
          chapter,
        );
      },
      { timeout: 60_000, intervals: [50] },
    )
    .toBe(true);
}
