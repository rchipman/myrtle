import { expect, test, type Browser, type Page } from "@playwright/test";
import {
  hostedLinkFor,
  hostedRef,
  removeTestReaders,
} from "./hosted-sign-in-link";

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
 * Or against Myrtle's hosted project, on a Mac whose Supabase CLI is signed
 * in to it (this one has no Docker): set both URLs to the project's own and
 * leave MAILPIT out. The readers are Resend's test addresses, and the test
 * fails if one is left behind (e2e/hosted-sign-in-link.ts).
 *
 * Two readers sign in with an email link, each reads only its own account
 * row, one signs out, the other deletes the account and its row is gone.
 * Then one reader signs in on two browsers and what they read on the first is
 * on the second. Google's own sign-in can't be driven here: the test goes as
 * far as Google's page, and a person does the rest.
 */
const SUPABASE = process.env.ACCOUNTS_E2E;
const MAILPIT = process.env.MAILPIT ?? "http://127.0.0.1:54324";
const KEY = process.env.SUPABASE_KEY ?? "";
const HOSTED = hostedRef(SUPABASE);
const RUN = `${Date.now()}`;
/** Every account made here, by a token of its own, so none is left behind. */
const made = new Set<string>();
/** Every address asked for a link: Supabase makes the account at that point. */
const asked = new Set<string>();
/** Emails already opened, so a second link waits for its own. */
const opened = new Set<string>();

const reader = (name: string) =>
  HOSTED ? `delivered+${name}-${RUN}@resend.dev` : `${name}-${RUN}@example.org`;

test.skip(
  !SUPABASE,
  "ACCOUNTS_E2E is not set (needs a Supabase with accounts on)",
);

test.setTimeout(240_000);

test.afterAll(async () => {
  for (const token of made)
    await fetch(`${SUPABASE}/rest/v1/rpc/delete_my_account`, {
      method: "POST",
      headers: {
        apikey: KEY,
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: "{}",
    });
  if (HOSTED)
    expect(await removeTestReaders(HOSTED, KEY, [...asked])).toEqual([]);
});

async function linkFor(email: string, returnTo: string): Promise<string> {
  if (HOSTED) return hostedLinkFor(HOSTED, email, returnTo);
  // Mailpit's API: newest first; poll until the link arrives.
  for (let i = 0; i < 30; i++) {
    const r = await fetch(
      `${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
    );
    const list = (await r.json()) as { messages?: Array<{ ID: string }> };
    const id = list.messages?.[0]?.ID;
    if (id && !opened.has(id)) {
      const m = (await (
        await fetch(`${MAILPIT}/api/v1/message/${id}`)
      ).json()) as { HTML?: string; Text?: string };
      const body = (m.HTML ?? "") + (m.Text ?? "");
      const href = body.match(/https?:\/\/[^\s"'<>]+verify[^\s"'<>]+/)?.[0];
      if (href) {
        opened.add(id);
        return href.replace(/&amp;/g, "&");
      }
    }
    await new Promise((res) => setTimeout(res, 1000));
  }
  throw new Error(`no sign-in email for ${email}`);
}

/** The access token this browser's session holds. */
const tokenOf = (page: Page) =>
  page.evaluate(() => {
    const s = localStorage.getItem("myrtle-account");
    return s ? (JSON.parse(s) as { access_token: string }).access_token : "";
  });

async function signIn(
  browser: Browser,
  email: string,
  read?: string,
): Promise<Page> {
  const ctx = await browser.newContext();
  // An idea read on this browser before it signs in.
  if (read)
    await ctx.addInitScript((idea) => {
      if (localStorage.getItem("myrtle-progress-2") === null)
        localStorage.setItem(
          "myrtle-progress-2",
          JSON.stringify({
            v: 2,
            takes: [{ idea, at: 1, day: "2026-12-01", seq: 1 }],
          }),
        );
    }, read);
  const page = await ctx.newPage();
  await page.goto("/journey/settings#account");
  await page.getByLabel("Email me a sign-in link").fill(email);
  asked.add(email);
  const sent = page.waitForResponse(
    (r) => r.url().includes("/auth/v1/otp") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Send the link" }).click();
  // Where the app asked the link to come back to, which the hosted link reuses.
  const returnTo = new URL((await sent).url()).searchParams.get("redirect_to");
  expect(returnTo).toBe(new URL("/journey/settings", page.url()).href);
  await expect(
    page.getByText(`We sent a sign-in link to ${email}`),
  ).toBeVisible();
  await page.goto(await linkFor(email, returnTo!));
  await expect(page.locator("#account")).toContainText("You’re signed in");
  await expect(page.locator("#account")).toContainText(email);
  made.add(await tokenOf(page));
  return page;
}

/** The account rows this browser's session can read, by Supabase's REST API. */
async function rowsSeenBy(page: Page): Promise<string[]> {
  const token = await tokenOf(page);
  const r = await fetch(`${SUPABASE}/rest/v1/accounts?select=id`, {
    headers: { apikey: KEY, authorization: `Bearer ${token}` },
  });
  return ((await r.json()) as Array<{ id: string }>).map((x) => x.id);
}

test("two readers sign in, one signs out, one deletes", async ({ browser }) => {
  const a = await signIn(browser, reader("ruth"));
  const b = await signIn(browser, reader("naomi"));

  const seenA = await rowsSeenBy(a);
  const seenB = await rowsSeenBy(b);
  expect(seenA).toHaveLength(1);
  expect(seenB).toHaveLength(1);
  expect(seenA[0]).not.toBe(seenB[0]);

  await a.getByRole("button", { name: "Sign out" }).click();
  await expect(a.locator("#account")).toContainText("Continue with Google");
  await expect(a.locator("#account")).toContainText("Continue with Apple");
  await expect(b.locator("#account")).toContainText("You’re signed in");

  const token = await tokenOf(b);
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

test("one reader, two browsers: the same account and the same progress", async ({
  browser,
}) => {
  const email = reader("boaz");
  const start = Date.now();
  const a = await signIn(browser, email, "running-from-god");
  await expect(a.locator("#account")).toContainText(
    "are saved to this account",
    {
      timeout: 60_000,
    },
  );
  // Supabase sends one address a link at most once a minute.
  await a.waitForTimeout(Math.max(0, start + 75_000 - Date.now()));
  const b = await signIn(browser, email);
  expect(await rowsSeenBy(b)).toEqual(await rowsSeenBy(a));
  await expect
    .poll(
      () => b.evaluate(() => localStorage.getItem("myrtle-progress-2") ?? ""),
      { timeout: 60_000 },
    )
    .toContain("running-from-god");
});

test("Continue with Google reaches Google's sign-in for Myrtle", async ({
  page,
}) => {
  test.skip(!HOSTED, "only the hosted project has Google's client");
  await page.goto("/journey/settings#account");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await page.waitForURL(/^https:\/\/accounts\.google\.com\//);
  expect(page.url()).not.toContain("/error");
  await expect(
    page.getByRole("textbox", { name: "Email or phone" }),
  ).toBeVisible();
});
