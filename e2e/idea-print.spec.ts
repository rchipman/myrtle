import { expect, test } from "@playwright/test";
import { hasPoppler, printed, qrOnSheet } from "./print";
import { readQr } from "./read-qr";

/**
 * A key idea's page on paper (idea-one-page-print, mock B with A's choices):
 * no controls and no Draft, every claim and source in full, the questions with
 * their choices, and the answers at the foot beside a QR code that reads back
 * to the page's address from the PDF itself.
 */

const SITE = "https://myrtlebible.org";

for (const theme of ["parchment", "ink"])
  for (const format of ["Letter", "A4"])
    test(`the binding of Isaac prints on two ${format} sheets from ${theme}`, async ({
      page,
    }) => {
      test.skip(!hasPoppler(), "needs poppler (brew install poppler)");
      const path = "/read/genesis/binding-of-isaac";
      await page.goto(path);
      await expect(page.locator("[data-qr]")).toBeHidden();
      // the claims past the third are folded on screen
      const last = page.getByText("Hebrews 11 reads Abraham");
      await expect(last).toBeHidden();

      const { pdf, sheets, text } = await printed(page, theme, format);
      expect(sheets).toBe(2);
      expect(text).toContain("Hebrews 11 reads Abraham");
      expect(text).toContain("1. The binding of Isaac. My Jewish Learning");
      expect(text).toContain("C. Testing Abraham");
      expect(text).toContain("1. C, Testing Abraham.");
      expect(text).not.toMatch(
        /draft|start this idea|show \d+ more|start the path|previous ·|next ·/i,
      );
      // printing folds them again
      await expect(last).toBeHidden();

      const code = await qrOnSheet(pdf, 2, 33);
      expect(code.inches).toBeCloseTo(0.9, 1);
      expect(readQr(code.modules)).toBe(SITE + path);
    });

test("a page opened from an idea prints with its own header", async ({
  page,
}) => {
  await page.goto("/read/genesis/binding-of-isaac");
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "Genesis", exact: true }).click();
  await expect(page).toHaveURL(/\/read\/genesis#/);
  // Next keeps the page that was left in the document, hidden
  await expect(page.locator('[data-handout="idea"]')).toBeHidden();
  await expect(page.locator('[data-handout="idea"]')).toBeAttached();
  const header = page.locator('header:has(> a[href="#main"])');
  await expect(header).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(header).toBeVisible();
});

test("an idea with a long text and a long address prints every section, in order", async ({
  page,
}) => {
  test.skip(!hasPoppler(), "needs poppler (brew install poppler)");
  await page.goto("/read/1-timothy/women-in-worship");
  const long = await printed(page, "parchment", "Letter");
  expect(long.sheets).toBe(3);
  // the text's last line, whole, comes before the next section's label: a run
  // over the sheet is not printed over
  const order = [
    "of a mother’s calling",
    "The verses",
    "Read the passage",
    "How sure we are",
    "Sources",
    "Questions",
    "Answers",
  ].map((s) => long.text.replaceAll("'", "’").lastIndexOf(s));
  expect(order).not.toContain(-1);
  expect(order).toEqual([...order].sort((a, b) => a - b));

  const path = "/read/1-thessalonians/suffering-like-the-churches-of-judea";
  await page.goto(path);
  const { pdf, sheets } = await printed(page, "ink", "Letter");
  const code = await qrOnSheet(pdf, sheets, 37);
  expect(readQr(code.modules)).toBe(SITE + path);
});
