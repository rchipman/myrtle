"use client";
/**
 * Starts account sync on every page (account-sync), and only while accounts
 * are on and this browser holds a session or is coming back from sign-in.
 * Otherwise it does nothing: supabase-js and the sync code are loaded by
 * dynamic import from here alone, so a signed-out reader's pages never talk
 * to the account service.
 */
import { useEffect } from "react";
import { SESSION_KEY } from "@/lib/account/client";
import { accountsOn, accountsOpen } from "@/lib/account/flag";
import { inviteLetsIn, takeInviteFromUrl } from "@/lib/account/invite";

function signedInHere(): boolean {
  try {
    if (localStorage.getItem(SESSION_KEY) !== null) return true;
  } catch {
    return false;
  }
  return new URLSearchParams(window.location.search).has("code");
}

export function AccountSync() {
  useEffect(() => {
    if (!accountsOn) return;
    // A /join link's code, on whatever page it lands (account-invite-codes).
    void takeInviteFromUrl();
    let stop: (() => void) | undefined;
    let live = true;
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      void (async () => {
        // Invite-only: the account must hold an invite before it syncs; one
        // that can't claim a place is signed out here (account-invite-codes).
        if (!accountsOpen) {
          const sb = await import("@/lib/account/client").then((m) =>
            m.supabase(),
          );
          const { data } = await sb.auth.getSession();
          if (
            data.session &&
            !(await inviteLetsIn(data.session.access_token))
          ) {
            await sb.auth.signOut({ scope: "local" });
            return;
          }
        }
        const m = await import("@/lib/account/sync");
        if (live) stop = m.startSync();
      })().catch(() => undefined);
    };
    // Signed in from another tab (an email link opened there): start here too.
    const onStorage = (e: StorageEvent) => {
      if (e.key === SESSION_KEY && e.newValue !== null) start();
    };
    if (signedInHere()) start();
    else window.addEventListener("storage", onStorage);
    return () => {
      live = false;
      window.removeEventListener("storage", onStorage);
      stop?.();
    };
  }, []);
  return null;
}
