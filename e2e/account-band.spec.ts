import { expect, test } from "@playwright/test";
import { standinSession } from "../scripts/dev/supabase-standin";

/**
 * The Account band at the top of Settings (account-band-top), without a real
 * Supabase. With accounts off, as Myrtle ships, Settings has no band and keeps
 * its progress-file card. The rest needs a dev server with accounts on, against
 * scripts/dev/supabase-standin.ts (its header has the commands), and
 * ACCOUNTS_STANDIN=1; signing in and deleting for real are accounts.spec.ts's.
 */
const ON = process.env.ACCOUNTS_STANDIN === "1";
const SETTINGS = "/journey/settings";
const SESSION = JSON.stringify(
  standinSession(
    "33333333-3333-4333-8333-333333333333",
    "ruth.abbott@example.org",
  ),
);

test("accounts off: no band, the progress file keeps its card", async ({
  page,
}) => {
  test.skip(
    ON || Boolean(process.env.ACCOUNTS_E2E),
    "this server has accounts on",
  );
  await page.goto(SETTINGS);
  await expect(page.locator("#questions")).toBeVisible();
  await expect(page.locator("#account")).toHaveCount(0);
  await expect(page.locator("#your-data")).toContainText("Your progress file");
});

test.describe("accounts on", () => {
  test.skip(!ON, "ACCOUNTS_STANDIN is not set");

  test("signed out: Google, an email link, the file at the foot", async ({
    page,
  }) => {
    await page.goto(SETTINGS);
    const band = page.locator("#account");
    await expect(
      band.getByRole("button", { name: "Continue with Google" }),
    ).toBeVisible();
    // Apple is off until its provider is (src/lib/account/service.ts)
    await expect(band).not.toContainText("Apple");
    await expect(band).not.toContainText("Facebook");
    const send = band.getByRole("button", { name: "Send the link" });
    // an address that isn't one is answered, not sent
    await band.getByLabel("Email me a sign-in link").fill("ruth");
    await send.click();
    await expect(band.getByRole("alert")).toContainText(
      "doesn't look like an email address",
    );
    // one progress file on the page, in the band, and it still downloads
    await expect(page.locator("#your-data")).toHaveCount(1);
    const file = page.waitForEvent("download");
    await band.getByRole("button", { name: "Download my progress" }).click();
    // and the same file comes back in, asked about in the band
    await band
      .locator('input[type="file"]')
      .setInputFiles(await (await file).path());
    await expect(
      band.getByRole("region", { name: "Confirm import" }),
    ).toBeVisible();
    await band.getByRole("button", { name: "Cancel" }).click();
  });

  test("signed in: who, Sign out, and delete asks in place", async ({
    page,
  }) => {
    await page.addInitScript(
      ([session]) => localStorage.setItem("myrtle-account", session),
      [SESSION],
    );
    await page.goto(SETTINGS);
    const band = page.locator("#account");
    await expect(band).toContainText("You’re signed in");
    await expect(band).toContainText("ruth.abbott@example.org");
    await expect(band.getByRole("button", { name: "Sign out" })).toBeEnabled();
    await band.getByRole("button", { name: "Delete my account" }).click();
    const ask = band.getByRole("group", { name: "Delete my account" });
    await expect(ask).toBeFocused();
    await ask.getByRole("button", { name: "Keep it" }).click();
    await expect(ask).toHaveCount(0);
    await expect(
      band.getByRole("button", { name: "Delete my account" }),
    ).toBeFocused();
  });

  test("an import's Undo is still there after signing out", async ({
    page,
  }) => {
    await page.goto(SETTINGS);
    // planted once, not on every load, so signing out holds
    await page.evaluate(
      (session) => localStorage.setItem("myrtle-account", session),
      SESSION,
    );
    await page.reload();
    const band = page.locator("#account");
    const file = page.waitForEvent("download");
    await band.getByRole("button", { name: "Download my progress" }).click();
    await band
      .locator('input[type="file"]')
      .setInputFiles(await (await file).path());
    await band.getByRole("button", { name: "Combine" }).click();
    const undo = band.getByRole("button", { name: "Undo import" });
    await expect(undo).toBeVisible();
    await band.getByRole("button", { name: "Sign out" }).click();
    await expect(
      band.getByRole("button", { name: "Continue with Google" }),
    ).toBeVisible();
    await expect(undo).toBeVisible();
  });
});
