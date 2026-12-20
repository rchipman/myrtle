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
import { accountsOn } from "@/lib/account/flag";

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
    if (!accountsOn || !signedInHere()) return;
    let stop: (() => void) | undefined;
    let live = true;
    void import("@/lib/account/sync").then((m) => {
      if (live) stop = m.startSync();
    });
    return () => {
      live = false;
      stop?.();
    };
  }, []);
  return null;
}
