/**
 * The idle-account sweep (account-idle-delete), as the privacy page promises:
 * an account unused for 3 years gets a warning email, and 30 days later it is
 * deleted with everything it keeps unless the reader comes back first.
 *
 * Run once a day by Vercel's cron (src/app/api/account/idle/route.ts). It
 * first deletes the accounts warned 30 or more days ago and not used since
 * (delete_idle_accounts), then warns the next accounts that have gone idle
 * (idle_accounts_to_warn), marking each warned only once Resend has taken its
 * email; a failed send goes to the back of the queue and is tried again on a
 * later day. The SQL is in
 * supabase/migrations/20261223000000_idle_accounts.sql.
 */
import { SITE_URL } from "@/lib/site";

/** Warnings sent in one run at most; the rest wait for the next day. */
export const WARN_PER_RUN = 50;

export type IdleEnv = {
  /** The Supabase project's URL. */
  url: string;
  /** Its secret key (service_role). */
  key: string;
  /** Sends one warning; resolves true once the mail service took it. */
  send: (to: string, id: string) => Promise<boolean>;
  fetch?: typeof fetch;
};

export type IdleResult = { deleted: number; warned: number; failed: number };

async function rpc<T>(env: IdleEnv, fn: string, args: object): Promise<T> {
  const r = await (env.fetch ?? fetch)(
    `${new URL(env.url).origin}/rest/v1/rpc/${fn}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: env.key,
        Authorization: `Bearer ${env.key}`,
      },
      body: JSON.stringify(args),
    },
  );
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${await r.text()}`);
  return (await r.json()) as T;
}

export async function sweepIdleAccounts(env: IdleEnv): Promise<IdleResult> {
  const deleted = await rpc<number>(env, "delete_idle_accounts", {});
  const due = await rpc<{ id: string; email: string }[]>(
    env,
    "idle_accounts_to_warn",
    { max_count: WARN_PER_RUN },
  );
  let warned = 0;
  let failed = 0;
  for (const a of due) {
    const sent = await env.send(a.email, a.id).catch(() => false);
    await rpc(env, "mark_idle_warned", { account: a.id, sent });
    if (sent) warned++;
    else failed++;
  }
  return { deleted, warned, failed };
}

/** The warning's words. `on` is the day the account will be deleted. */
export function warningEmail(on: Date) {
  const day = on.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const settings = `${SITE_URL}/journey/settings`;
  return {
    subject: "Your Myrtle account will be deleted in 30 days",
    text: [
      "Hello,",
      "",
      "You haven't used your Myrtle account for 3 years. As our privacy page says, we don't keep accounts nobody uses, so on " +
        day +
        " we will delete it, with the progress, notes and settings it keeps.",
      "",
      `To keep it, sign in once before then: ${settings}`,
      "",
      "If you'd rather it went, you needn't do anything. Myrtle stays free to read without an account.",
      "",
      "Myrtle",
      SITE_URL,
    ].join("\n"),
  };
}

/** Sends a warning through Resend's API (resend.com/docs/api-reference). */
export function resendSender(opts: {
  apiKey: string;
  from: string;
  now?: () => Date;
  fetch?: typeof fetch;
}): IdleEnv["send"] {
  return async (to, id) => {
    const now = opts.now?.() ?? new Date();
    const mail = warningEmail(new Date(now.getTime() + 30 * 86_400_000));
    const r = await (opts.fetch ?? fetch)("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${opts.apiKey}`,
        // One warning per account per day, however often the run is retried.
        "Idempotency-Key": `idle-warning/${id}/${now.toISOString().slice(0, 10)}`,
      },
      body: JSON.stringify({ from: opts.from, to: [to], ...mail }),
    });
    return r.ok;
  };
}
