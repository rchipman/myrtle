"use client";
/**
 * Myrtle accounts in the browser (account-signin). Browser-only supabase-js:
 * the PKCE flow, the session kept in localStorage, no cookies, nothing on the
 * server, so every page stays static. supabase-js is loaded by dynamic import
 * the first time the Account section asks for it, and never while accounts
 * are off.
 *
 * Sign-in leaves for Google (or the reader's email) and comes back to
 * Settings, where this client, loading again, finishes it from the `code` in
 * the address. Delete my account calls delete_my_account() (the migration in
 * supabase/migrations), which removes the reader's auth user; every row of
 * theirs goes with it by cascade. No service key exists in the browser or
 * anywhere in the app.
 */
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { ACCOUNTS } from "./flag";
import {
  hasEmail,
  SETTINGS_EDITED_KEY,
  SETTINGS_SYNCED_KEY,
  SYNC_OWNER_KEY,
} from "./sync-core";

/** Where sign-in returns: the Account section of Settings. */
export const RETURN_PATH = "/journey/settings";

/** The session key in localStorage, so tests and Settings can name it. */
export const SESSION_KEY = "myrtle-account";

let client: Promise<SupabaseClient> | null = null;

export function supabase(): Promise<SupabaseClient> {
  if (!ACCOUNTS) return Promise.reject(new Error("Accounts are off"));
  const { url, key } = ACCOUNTS;
  client ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(url, key, {
      auth: {
        flowType: "pkce",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: window.localStorage,
        storageKey: SESSION_KEY,
      },
    }),
  );
  return client;
}

function returnTo() {
  return `${window.location.origin}${RETURN_PATH}`;
}

export type AccountError = { error: string };

/**
 * The sign-in services a reader can choose, beside the email link. Each goes
 * through Supabase's OAuth redirect: no Google, Meta or Apple script on any
 * page.
 */
export type Provider = "google" | "facebook" | "apple";

/**
 * What each asks for: Facebook only the public profile and email; Apple only
 * the email, which the reader may hide behind Apple's private relay (Apple
 * sends no name through this redirect flow, so none is asked for).
 */
const SCOPES: Record<Provider, string | undefined> = {
  google: undefined,
  facebook: "public_profile email",
  apple: "email",
};

/** Leaves for the service; the page comes back signed in. */
export async function signInWith(
  provider: Provider,
): Promise<AccountError | null> {
  const sb = await supabase();
  const { error } = await sb.auth.signInWithOAuth({
    provider,
    options: { redirectTo: returnTo(), scopes: SCOPES[provider] },
  });
  return error ? { error: friendly(error.message) } : null;
}

export const signInWithGoogle = () => signInWith("google");
export const signInWithFacebook = () => signInWith("facebook");
export const signInWithApple = () => signInWith("apple");

/** A plain check before Supabase sees it; the server checks again. */
export function looksLikeEmail(s: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
}

/** Sends the sign-in link. Never creates a second account for one address. */
export async function sendEmailLink(
  email: string,
): Promise<AccountError | null> {
  if (!looksLikeEmail(email))
    return { error: "That doesn't look like an email address." };
  const sb = await supabase();
  const { error } = await sb.auth.signInWithOtp({
    email: email.trim(),
    options: { emailRedirectTo: returnTo(), shouldCreateUser: true },
  });
  return error ? { error: friendly(error.message) } : null;
}

export async function signOut(): Promise<AccountError | null> {
  const sb = await supabase();
  // "local": this browser only, so another device stays signed in.
  const { error } = await sb.auth.signOut({ scope: "local" });
  return error ? { error: friendly(error.message) } : null;
}

/**
 * Deletes the account and every row of it, then signs this browser out. The
 * progress here stays. Its owner record stays too when it holds the email's
 * hash: that is how the same reader's next account takes it up, and how
 * another reader's doesn't. With only the deleted account's id, which can
 * never sign in again, nobody could, so it goes back to being this browser's
 * own (after signing out, so a sync under way can't mark it again).
 */
export async function deleteAccount(): Promise<AccountError | null> {
  const sb = await supabase();
  const { error } = await sb.rpc("delete_my_account");
  if (error) return { error: friendly(error.message) };
  await sb.auth.signOut({ scope: "local" });
  try {
    if (!hasEmail(localStorage.getItem(SYNC_OWNER_KEY)))
      localStorage.removeItem(SYNC_OWNER_KEY);
    // The next account's first sync here is a first sync.
    localStorage.removeItem(SETTINGS_SYNCED_KEY);
    localStorage.removeItem(SETTINGS_EDITED_KEY);
  } catch {}
  return null;
}

/**
 * The session now, then every change (sign-in finishing, sign-out, a refresh
 * that fails). Returns the unsubscribe. A failed sign-in that came back in the
 * address (an expired or already used link) arrives as `error`, and so does
 * a return that didn't sign in (a link opened in another browser has no PKCE
 * verifier here, so Supabase leaves the code unused). `returned` says the
 * page came back from sign-in, read before Supabase clears the address.
 */
export function watchSession(
  on: (s: Session | null, error?: string, returned?: boolean) => void,
): () => void {
  let stop = () => {};
  let live = true;
  const failed = linkError();
  const returned =
    !!failed || new URLSearchParams(window.location.search).has("code");
  void supabase()
    .then(async (sb) => {
      if (!live) return;
      const { data } = sb.auth.onAuthStateChange((_event, session) =>
        on(session),
      );
      stop = () => data.subscription.unsubscribe();
      const { data: s, error } = await sb.auth.getSession();
      if (!live) return;
      let problem = failed ?? (error ? friendly(error.message) : undefined);
      // Supabase clears the code only when its exchange succeeds, so a code
      // still in the address failed, even if an older session is kept.
      if (new URLSearchParams(window.location.search).has("code")) {
        problem ??= friendly("code verifier");
        window.history.replaceState(null, "", `${RETURN_PATH}#account`);
      }
      on(s.session, problem, returned);
    })
    .catch(() => {
      // supabase-js didn't load (offline, a blocked chunk): signed out, said so.
      if (live) on(null, friendly("Failed to fetch"));
    });
  return () => {
    live = false;
    stop();
  };
}

/** An error Supabase put in the return address, cleared from it once read. */
function linkError(): string | undefined {
  const q = new URLSearchParams(window.location.search);
  const h = new URLSearchParams(window.location.hash.slice(1));
  const msg = q.get("error_description") ?? h.get("error_description");
  if (!msg) return undefined;
  window.history.replaceState(null, "", `${RETURN_PATH}#account`);
  return friendly(msg);
}

/** Supabase's messages, in Myrtle's plain words where we know them. */
export function friendly(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("code verifier") || m.includes("both auth code"))
    return "Open the sign-in link in the same browser you asked for it from, or ask for a new one here.";
  if (m.includes("expired") || m.includes("invalid"))
    return "That sign-in link has expired or was already used. Ask for a new one.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Too many sign-in emails just now. Wait a few minutes, then try again.";
  if (m.includes("fetch") || m.includes("network"))
    return "Myrtle couldn't reach the sign-in service. Check your connection and try again.";
  return "Something went wrong signing in. Try again in a moment.";
}
