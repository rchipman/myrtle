import { expect, test, type Browser, type Page } from "@playwright/test";

/**
 * Myrtle accounts end to end (account-signin). Runs only when ACCOUNTS_E2E
 * names the Supabase it signs in against, with its mail catcher, and the dev
 * server under test was started with accounts on for that same project:
 *
 *   supabase start            # local, needs Docker; Mailpit on :54324
 *   NEXT_PUBLIC_ACCOUNTS=1 NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 \
 *     NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key> npm run dev
 *   ACCOUNTS_E2E=http://127.0.0.1:54321 MAILPIT=http://127.0.0.1:54324 \
 *     SUPABASE_KEY=<publishable key> npx playwright test accounts
 *
 * Two browsers sign in with an email link, each reads only its own account
 * row, one signs out, the other deletes the account and its row is gone.
 * Google can't be driven here; it is checked by hand once Rob's OAuth client
 * exists (account-signin's need-do steps).
 */
const SUPABASE = process.env.ACCOUNTS_E2E;
const MAILPIT = process.env.MAILPIT ?? "http://127.0.0.1:54324";
const KEY = process.env.SUPABASE_KEY ?? "";

test.skip(
  !SUPABASE,
  "ACCOUNTS_E2E is not set (needs a Supabase with accounts on)",
);

async function linkFor(email: string): Promise<string> {
  // Mailpit's API: newest first; poll until the link arrives.
  for (let i = 0; i < 30; i++) {
    const r = await fetch(
      `${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
    );
    const list = (await r.json()) as { messages?: Array<{ ID: string }> };
    const id = list.messages?.[0]?.ID;
    if (id) {
      const m = (await (
        await fetch(`${MAILPIT}/api/v1/message/${id}`)
      ).json()) as { HTML?: string; Text?: string };
      const body = (m.HTML ?? "") + (m.Text ?? "");
      const href = body.match(/https?:\/\/[^\s"'<>]+verify[^\s"'<>]+/)?.[0];
      if (href) return href.replace(/&amp;/g, "&");
    }
    await new Promise((res) => setTimeout(res, 1000));
  }
  throw new Error(`no sign-in email for ${email}`);
}

async function signIn(browser: Browser, email: string): Promise<Page> {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto("/journey/settings#account");
  await page.getByLabel("Email me a sign-in link").fill(email);
  await page.getByRole("button", { name: "Send the link" }).click();
  await expect(
    page.getByText(`We sent a sign-in link to ${email}`),
  ).toBeVisible();
  await page.goto(await linkFor(email));
  await expect(page.locator("#account")).toContainText("You’re signed in");
  await expect(page.locator("#account")).toContainText(email);
  return page;
}

/** The account rows this browser's session can read, by Supabase's REST API. */
async function rowsSeenBy(page: Page): Promise<string[]> {
  const token = await page.evaluate(() => {
    const s = localStorage.getItem("myrtle-account");
    return s ? (JSON.parse(s) as { access_token: string }).access_token : "";
  });
  const r = await fetch(`${SUPABASE}/rest/v1/accounts?select=id`, {
    headers: { apikey: KEY, authorization: `Bearer ${token}` },
  });
  return ((await r.json()) as Array<{ id: string }>).map((x) => x.id);
}

test("sign in on two browsers, sign out, delete", async ({ browser }) => {
  const stamp = Date.now();
  const a = await signIn(browser, `ruth-${stamp}@example.org`);
  const b = await signIn(browser, `naomi-${stamp}@example.org`);

  const seenA = await rowsSeenBy(a);
  const seenB = await rowsSeenBy(b);
  expect(seenA).toHaveLength(1);
  expect(seenB).toHaveLength(1);
  expect(seenA[0]).not.toBe(seenB[0]);

  await a.getByRole("button", { name: "Sign out" }).click();
  await expect(a.locator("#account")).toContainText("Continue with Google");
  await expect(a.locator("#account")).toContainText("Continue with Apple");
  await expect(b.locator("#account")).toContainText("You’re signed in");

  const token = await b.evaluate(
    () =>
      (
        JSON.parse(localStorage.getItem("myrtle-account")!) as {
          access_token: string;
        }
      ).access_token,
  );
  await b.getByRole("button", { name: "Delete my account" }).click();
  await b
    .getByRole("group", { name: "Delete my account" })
    .getByRole("button", { name: "Delete my account" })
    .click();
  await expect(b.locator("#account")).toContainText("Your account is deleted");
  await expect(b.locator("#account")).toContainText("Continue with Google");

  // The deleted reader's old token now reads nothing.
  const r = await fetch(`${SUPABASE}/rest/v1/accounts?select=id`, {
    headers: { apikey: KEY, authorization: `Bearer ${token}` },
  });
  const left = r.ok ? ((await r.json()) as unknown[]) : [];
  expect(left).toHaveLength(0);
});
