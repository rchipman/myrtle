import { readFileSync } from "node:fs";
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

  test("into the reader's own calendar, by its own link", async ({ page }) => {
    await page.clock.install({ time: new Date("2027-01-04T09:00:00") });
    let downloads = 0;
    page.on("download", () => downloads++);
    await page.goto("/journey#plan-nt");
    const box = panel(page);
    const add = box.getByRole("button", { name: "Add to calendar" });
    const ask = box.getByRole("group", { name: "Add to calendar" });
    const time = ask.getByLabel("Each day at");
    const download = ask.getByRole("button", { name: "Download", exact: true });

    // starting a plan gives no file, and no switch offers one
    await expect(box.getByRole("button", { name: "Start plan" })).toBeVisible();
    await expect(box.getByRole("switch")).toHaveCount(0);
    await expect(add).toHaveCount(0);
    await box.getByRole("button", { name: "Start plan" }).click();
    await expect(box).toContainText("Today, day 1 of 30");

    // it is a plain link, so Read stays the one button
    await expect(add).toHaveCSS("border-top-width", "0px");
    await expect(add).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    expect((await add.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(add.locator("svg")).toBeVisible();

    // nor does the link, until a time is picked
    await add.click();
    await expect(ask).toBeFocused();
    await ask.getByRole("button", { name: "Not now" }).click();
    await expect(add).toBeFocused();
    await add.click();
    await time.fill("");
    await download.click();
    await expect(ask.getByRole("alert")).toContainText("Pick a time");
    expect(downloads).toBe(0);
    await time.fill("06:30");
    const saved = page.waitForEvent("download");
    await download.click();
    const file = await saved;
    expect(file.suggestedFilename()).toBe("myrtle-reading-plan.ics");
    const ics = readFileSync(await file.path(), "utf8");
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(30);
    expect(ics).toMatch(/DTSTART;TZID=[^:]+:20270104T063000/);
    await expect(box.getByRole("status")).toContainText("Open the file");
    await expect(add).toBeFocused();

    // a new last day is saved with its file
    await box.getByRole("link", { name: "Change plan" }).click();
    await expect(box.getByRole("switch")).toHaveCount(0);
    await add.click();
    await expect(ask).toContainText("delete its old reminders first");
    const same = page.waitForEvent("download");
    await download.click();
    await same;
    await expect(box.getByRole("status")).toContainText("Open the file");
    await box.getByLabel("Last day").fill("2027-01-20");
    await expect(box.getByRole("status")).toBeEmpty();
    await add.click();
    const again = page.waitForEvent("download");
    await ask.getByRole("button", { name: "Save and download" }).click();
    const next = readFileSync(await (await again).path(), "utf8");
    expect(next.match(/BEGIN:VEVENT/g)).toHaveLength(17);
    await expect(box).toContainText("Today, day 1 of 17");

    // Save alone gives no file
    expect(downloads).toBe(3);
    await box.getByRole("link", { name: "Change plan" }).click();
    await box.getByLabel("Last day").fill("2027-01-25");
    await box.getByRole("button", { name: "Save", exact: true }).click();
    await expect(box).toContainText("Today, day 1 of 22");
    expect(downloads).toBe(3);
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

  /** Two months of the New Testament, begun on 4 January, looked at on a later day. */
  const begunThenOn = async (page: Page, day: string) => {
    await page.clock.install({ time: new Date("2027-01-04T09:00:00") });
    await page.goto("/journey#plan-nt");
    await panel(page).getByRole("radio", { name: "2 months" }).click();
    await panel(page).getByRole("button", { name: "Start plan" }).click();
    await expect(panel(page)).toContainText("Today, day 1 of 60");
    await page.clock.setFixedTime(new Date(`${day}T09:00:00`));
    await page.goto("/journey");
  };
  const continueReading = (page: Page) =>
    page.getByRole("link", { name: "Continue reading" });

  for (const way of ["Spread it out", "Move the end date"])
    test(`four days on: ${way} gives what it says`, async ({ page }) => {
      await begunThenOn(page, "2027-01-08");
      const box = panel(page);
      await expect(
        box.getByRole("heading", { name: "Welcome back" }),
      ).toBeVisible();
      await expect(box).toContainText("Matthew 1 is next.");
      await expect(box).not.toContainText(/missed|behind|overdue/i);
      const said = await box
        .locator("div")
        .filter({ has: page.getByRole("button", { name: way }) })
        .last()
        .innerText();
      const [, end] = said.match(/(?:to|on) (\d+ [A-Z][a-z]+)/)!;
      const [, each] = said.match(/about (\d+) minutes? a day/i)!;
      await box.getByRole("button", { name: way }).click();
      const title = box.locator("#plan-title");
      await expect(title).toHaveText(/^Matthew 1 to \d+$/);
      await expect(title).toBeFocused();
      // what it said is what the plan now is, after a reload too
      await page.reload();
      await box.getByRole("link", { name: "Change plan" }).click();
      await expect(box).toContainText(`a day, to ${end}`);
      await expect(box.getByText(each, { exact: true })).toBeVisible();
    });

  test("changed to a new last day, by length and by date", async ({ page }) => {
    await begunThenOn(page, "2027-01-05");
    const box = panel(page);
    await box.getByRole("link", { name: "Change plan" }).click();
    await expect(
      box.getByRole("heading", { name: "Change plan" }),
    ).toBeFocused();
    await box.getByRole("button", { name: "Set how long instead" }).click();
    await box.getByRole("radio", { name: "3 months" }).click();
    await expect(box).toContainText("a day, to 4 April");
    await box.getByRole("button", { name: "Set the last day instead" }).click();
    await box.getByLabel("Last day").fill("2027-01-01");
    await box.getByRole("button", { name: "Save" }).click();
    await expect(box.getByRole("alert")).toContainText("Pick a last day from");
    await box.getByLabel("Last day").fill("2027-03-31");
    await box.getByRole("button", { name: "Save" }).click();
    await expect(box).toContainText("Today, day 2 of 87");
    expect(new URL(page.url()).hash).toBe("");
  });

  test("paused it asks nothing, and carries on where it was", async ({
    page,
  }) => {
    await begunThenOn(page, "2027-01-05");
    const box = panel(page);
    // somewhere to go back to: outlined while the plan leads
    await page.goto("/read/ruth/kinsman-redeemer");
    await expect
      .poll(() =>
        page.evaluate(() =>
          Object.values(localStorage).some((v) => v.includes(`"lastViewed":{`)),
        ),
      )
      .toBe(true);
    await page.goto("/journey");
    await expect(continueReading(page)).not.toHaveClass(/(^| )bg-ink( |$)/);
    await box.getByRole("link", { name: "Change plan" }).click();
    await box.getByRole("button", { name: "Pause plan" }).click();
    await expect(
      box.getByRole("heading", { name: "Your plan is paused" }),
    ).toBeFocused();
    await expect(continueReading(page)).toHaveClass(/(^| )bg-ink( |$)/);
    await page.clock.setFixedTime(new Date("2027-01-20T09:00:00"));
    await page.reload();
    await expect(box).toContainText("Matthew 1 is next.");
    await box.getByRole("button", { name: "Carry on" }).click();
    await expect(box).toContainText("Today, day 2 of 60");
  });

  test("ended, after asking, and another is offered", async ({ page }) => {
    await begunThenOn(page, "2027-01-05");
    const box = panel(page);
    await box.getByRole("link", { name: "Change plan" }).click();
    await box.getByRole("button", { name: "End plan" }).click();
    await expect(box).toContainText("Everything you have read stays read.");
    await box.getByRole("button", { name: "Keep it" }).click();
    await expect(box.getByRole("button", { name: "End plan" })).toBeFocused();
    await box.getByRole("button", { name: "End plan" }).click();
    await box
      .getByRole("group", { name: "End plan" })
      .getByRole("button", { name: "End plan" })
      .click();
    await expect(
      box.getByRole("heading", { name: "Read to a plan" }),
    ).toBeFocused();
    await expect(box).not.toContainText("You have finished");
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
