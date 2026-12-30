/**
 * The sign-in link Supabase just emailed a test reader on Myrtle's hosted
 * project, for accounts.spec.ts: there is no mail catcher there. Only for
 * Resend's own test addresses (delivered+<label>@resend.dev), which reach no
 * inbox and no reader. The link is put together from what Supabase keeps for
 * that address, read by the signed-in Supabase CLI, read-only.
 */
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const TEST_ADDRESS = /^delivered\+[a-z0-9-]+@resend\.dev$/;

/** The project's ref when `url` is a hosted project, else null (a local one). */
export function hostedRef(url: string | undefined): string | null {
  return url?.match(/^https:\/\/([a-z0-9]{20})\.supabase\.co\/?$/)?.[1] ?? null;
}

async function query<T>(ref: string, sql: string): Promise<T[]> {
  // The link to the project is kept out of the repo.
  const dir = mkdtempSync(join(tmpdir(), "myrtle-accounts-e2e-"));
  const cli = (...args: string[]) =>
    run("npx", ["--yes", "supabase", "--workdir", dir, ...args], {
      timeout: 60_000,
    });
  try {
    await cli("link", "--project-ref", ref);
    const { stdout } = await cli("db", "query", "--remote", "--read-only", sql);
    return (JSON.parse(stdout.slice(stdout.indexOf("{"))) as { rows: T[] })
      .rows;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function mustBeTest(email: string) {
  if (!TEST_ADDRESS.test(email))
    throw new Error(`${email} isn't a Resend test address`);
}

type Waiting = { email: string; signup: string; link: string };

/** The test readers among `emails` who exist, with any link still unused. */
function waiting(ref: string, emails: string[]): Promise<Waiting[]> {
  emails.forEach(mustBeTest);
  return query<Waiting>(
    ref,
    `select email, coalesce(confirmation_token, '') as signup, coalesce(recovery_token, '') as link from auth.users where email in (${emails.map((e) => `'${e}'`).join(", ")})`,
  );
}

/**
 * Deletes the test readers a run made and left (a sign-in that failed after
 * its email went out), each as itself: its unused link signs it in and it
 * calls delete_my_account(). The database is only ever read here. Returns the
 * addresses still there.
 */
export async function removeTestReaders(
  ref: string,
  key: string,
  emails: string[],
): Promise<string[]> {
  if (!emails.length) return [];
  const left = await waiting(ref, emails);
  if (!left.length) return [];
  const post = (path: string, body: object, token = key) =>
    fetch(`https://${ref}.supabase.co${path}`, {
      method: "POST",
      headers: {
        apikey: key,
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
  for (const { signup, link } of left) {
    const r = await post("/auth/v1/verify", {
      type: "email",
      token_hash: signup || link,
    });
    const { access_token } = (await r.json()) as { access_token?: string };
    if (access_token)
      await post("/rest/v1/rpc/delete_my_account", {}, access_token);
  }
  return (await waiting(ref, emails)).map((r) => r.email);
}

export async function hostedLinkFor(
  ref: string,
  email: string,
  returnTo: string,
): Promise<string> {
  const [row] = await waiting(ref, [email]);
  const token = row?.signup || row?.link;
  if (!token) throw new Error(`no sign-in link waiting for ${email}`);
  return `https://${ref}.supabase.co/auth/v1/verify?${new URLSearchParams({
    token,
    type: row.signup ? "signup" : "magiclink",
    redirect_to: returnTo,
  })}`;
}
