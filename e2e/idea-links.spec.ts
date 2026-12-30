import { expect, test } from "@playwright/test";

/**
 * A link to a key idea opens its deck, and a finished one also offers the
 * whole idea on one page (idea-links-open-deck, mock B).
 */
const BOOK = "/read/genesis";

for (const width of [390, 1280]) {
  test(`a story opens its deck and comes back; a finished one reads on one page, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    // six ideas read, the first three finished
    await page.goto(`/tfl/state?preset=mid-genesis&to=${BOOK}`);
    await page.waitForURL(`**${BOOK}`);
    const row = page.locator("#idea-good-world");
    await expect(row.getByText("Finished")).toBeVisible();
    await expect(
      page.getByRole("link", { name: /^Read on one page/ }),
    ).toHaveCount(3);

    // an idea only read has no mark of its own (Rob, 2026-12-29: "drop 'read'")
    const list = page.locator('[id^="idea-"]');
    await expect(list.getByText("Read", { exact: true })).toHaveCount(0);

    // a finished idea's words end where the others' do
    const edges = await list.evaluateAll((rows) =>
      rows.map((li) => {
        const words = li.querySelector("h4")!.parentElement!;
        return Math.round(words.getBoundingClientRect().right);
      }),
    );
    expect(new Set(edges).size).toBe(1);

    // anywhere on the row's words opens the deck
    const words = row.getByText("Genesis opens with one God");
    await words.scrollIntoViewIfNeeded();
    await words.click({ force: true });
    await page.waitForURL(`**${BOOK}/open/good-world`);
    await page.getByRole("link", { name: "Close the idea" }).click();
    await page.waitForURL(/\/read\/genesis(#.*)?$/);

    await row.getByRole("link", { name: /^Read on one page/ }).click();
    await page.waitForURL(`**${BOOK}/good-world`);
    // the idea just opened: no pill offering to continue to it
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Continue:/ })).toHaveCount(0);
  });
}

test("a reader who has finished nothing sees no one-page links", async ({
  page,
}) => {
  await page.goto(BOOK);
  await expect(page.locator("#idea-good-world")).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^Read on one page/ }),
  ).toHaveCount(0);
});
