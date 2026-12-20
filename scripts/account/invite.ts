/**
 * Makes an invite code (account-invite-codes) and prints its link:
 *
 *   npm run invite -- --label "Grace Church" --uses 25 [--days 90]
 *
 * --uses is how many accounts it may open; --days how long it stays open
 * (90 unless given). It calls make_invite() in the account database with the
 * project's secret key, SUPABASE_SECRET_KEY, from the environment or .env
 * (never in the app or the repo), at NEXT_PUBLIC_SUPABASE_URL. Against the
 * stand-in on this Mac (scripts/dev/supabase-standin.ts) the key is
 * "standin-service" and the link points at the local dev server with
 * --site http://127.0.0.1:3000.
 */
import { parseArgs } from "node:util";
import { SITE_URL } from "../../src/lib/site";

export function inviteLink(site: string, code: string) {
  return `${site.replace(/\/$/, "")}/join?code=${encodeURIComponent(code)}`;
}

async function main() {
  try {
    process.loadEnvFile(".env");
  } catch {
    // No .env: the environment alone.
  }
  const { values } = parseArgs({
    options: {
      label: { type: "string" },
      uses: { type: "string" },
      days: { type: "string", default: "90" },
      site: { type: "string", default: SITE_URL },
    },
  });
  const uses = Number(values.uses);
  const days = Number(values.days);
  if (!values.label?.trim() || !(uses >= 1) || !(days >= 1)) {
    console.error(
      'usage: npm run invite -- --label "Grace Church" --uses 25 [--days 90]',
    );
    process.exit(2);
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    console.error(
      "invite: needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (in .env)",
    );
    process.exit(1);
  }
  const r = await fetch(`${new URL(url).origin}/rest/v1/rpc/make_invite`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: key,
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      label: values.label.trim(),
      uses: Math.floor(uses),
      days: Math.floor(days),
    }),
  });
  const body = (await r.json().catch(() => null)) as unknown;
  if (!r.ok || typeof body !== "string") {
    console.error(`invite: the database refused (${r.status})`, body);
    process.exit(1);
  }
  console.log(
    `${values.label.trim()}: ${Math.floor(uses)} account${uses < 2 ? "" : "s"}, ${Math.floor(days)} day${days < 2 ? "" : "s"}`,
  );
  console.log(inviteLink(values.site, body));
}

if (process.argv[1] === import.meta.filename) void main();
