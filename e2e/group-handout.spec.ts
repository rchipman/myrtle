import { expect, test } from "@playwright/test";
import { hasPoppler, printed, qrOnSheet, whiteShare } from "./print";
import { readQr } from "./read-qr";

/**
 * The printed group plan (group-handout-qr; Rob, 2026-12-27: "maybe it should
 * have a QR code?", and the Draft badge: "yes drop from the print page"): one
 * page on Letter and A4 from either theme, no Draft, and a QR code that reads
 * back to the page's address from the PDF itself.
 */

for (const theme of ["parchment", "ink"])
  for (const format of ["Letter", "A4"])
    test(`the group plan prints on one ${format} page from ${theme}, its QR code opening the page`, async ({
      page,
    }) => {
      test.skip(!hasPoppler(), "needs poppler (brew install poppler)");
      await page.goto("/groups");
      // on screen: the badge stays and the code doesn't show
      await expect(page.locator("[data-handout] header")).toContainText(
        "Draft",
      );
      await expect(page.locator("[data-qr]")).toBeHidden();

      const { pdf, sheets, text } = await printed(page, theme, format);
      expect(sheets).toBe(1);
      expect(await whiteShare(pdf, 1)).toBeGreaterThan(0.6);
      expect(text).not.toMatch(/draft/i);
      expect(text).toContain("myrtlebible.org/groups");

      const code = await qrOnSheet(pdf, 1, 29);
      expect(code.inches).toBeCloseTo(0.9, 1);
      expect(readQr(code.modules)).toBe("https://myrtlebible.org/groups");
    });
