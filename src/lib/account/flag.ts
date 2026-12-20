/**
 * Myrtle accounts' off switch (account-signin, 2026-12-20). Accounts are on
 * only when the build has NEXT_PUBLIC_ACCOUNTS=1 (open to every reader) or
 * NEXT_PUBLIC_ACCOUNTS=invite (open only on browsers that used an invite
 * code, account-invite-codes) and the Supabase project's URL and publishable
 * key; anything missing leaves them off, and off is how they ship. Off, no sign-in entry shows anywhere and supabase-js is never
 * loaded (it comes in by dynamic import from the Account section alone), so
 * no page talks to Supabase or Google.
 *
 * Next.js inlines NEXT_PUBLIC_ values at build time only when each is read by
 * its full name, so the three reads below stay spelled out.
 */
export type AccountsConfig = { url: string; key: string; open: boolean };

/** The config when accounts are on, else null. Pure, for the tests. */
export function accountsConfig(env: {
  on?: string;
  url?: string;
  key?: string;
}): AccountsConfig | null {
  if ((env.on !== "1" && env.on !== "invite") || !env.url || !env.key)
    return null;
  try {
    const u = new URL(env.url);
    // A project URL is https, or http on this Mac for a local Supabase.
    const local = u.hostname === "127.0.0.1" || u.hostname === "localhost";
    if (u.protocol !== "https:" && !(local && u.protocol === "http:"))
      return null;
    return { url: u.origin, key: env.key, open: env.on === "1" };
  } catch {
    return null;
  }
}

export const ACCOUNTS = accountsConfig({
  on: process.env.NEXT_PUBLIC_ACCOUNTS,
  url: process.env.NEXT_PUBLIC_SUPABASE_URL,
  key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});

/** The account service is set up: sync runs for a reader signed in here. */
export const accountsOn = ACCOUNTS !== null;

/** Sign-in shows to every reader, no invite needed. */
export const accountsOpen = ACCOUNTS?.open === true;

/** The Supabase origin the CSP's connect-src gains while accounts are on. */
export function accountsOrigin(c: AccountsConfig | null = ACCOUNTS) {
  return c ? c.url : null;
}

/**
 * Whether sign-in is open to every reader. On a browser, an invite code may
 * open it too: useSignInHere() in invite.ts says so for this browser.
 */
export function signInAvailable(): boolean {
  return accountsOpen;
}
