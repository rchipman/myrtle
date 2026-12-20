/**
 * The daily idle-account sweep (account-idle-delete): Vercel's cron calls
 * this once a day (vercel.json `crons`) with `Authorization: Bearer
 * $CRON_SECRET`, which Vercel adds itself once CRON_SECRET is set on the
 * project. Anyone else gets a 401. The work is sweepIdleAccounts
 * (src/lib/account/idle.ts).
 *
 * Needs, on the server only: CRON_SECRET, NEXT_PUBLIC_SUPABASE_URL,
 * SUPABASE_SECRET_KEY and RESEND_API_KEY (IDLE_MAIL_FROM optional). While
 * accounts don't exist yet some are missing, and it answers 503 saying which,
 * touching nothing.
 */
import { resendSender, sweepIdleAccounts } from "@/lib/account/idle";

const FROM = "Myrtle <support@myrtlebible.org>";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`)
    return Response.json({ error: "not allowed" }, { status: 401 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  const apiKey = process.env.RESEND_API_KEY;
  const missing = [
    !url && "NEXT_PUBLIC_SUPABASE_URL",
    !key && "SUPABASE_SECRET_KEY",
    !apiKey && "RESEND_API_KEY",
  ].filter(Boolean);
  if (!url || !key || !apiKey)
    return Response.json({ skipped: "not set up", missing }, { status: 503 });
  try {
    const result = await sweepIdleAccounts({
      url,
      key,
      send: resendSender({ apiKey, from: process.env.IDLE_MAIL_FROM || FROM }),
    });
    console.log("idle accounts", result);
    return Response.json(result);
  } catch (e) {
    console.error("idle accounts", e);
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
