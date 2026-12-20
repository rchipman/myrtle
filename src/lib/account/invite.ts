"use client";
/**
 * Invite codes in the browser (account-invite-codes). While sign-in is
 * invite-only (NEXT_PUBLIC_ACCOUNTS=invite), a link from Rob,
 * /join?code=ABC, lands on Settings with ?invite=ABC. AccountSync asks the
 * account service whether that code is open (check_invite, a visitor may
 * call it, no supabase-js needed) and keeps the answer in this browser:
 * open, sign-in shows here from then on; used up, ended or unknown, the
 * Account section says so and shows no sign-in. Once the reader signs in,
 * their account claims the code (claim_invite), which counts one use.
 *
 * Without a code nothing here runs, and no sign-in entry shows anywhere.
 */
import { useSyncExternalStore } from "react";
import { SESSION_KEY } from "./client";
import { ACCOUNTS, accountsOpen } from "./flag";

export const INVITE_KEY = "myrtle-invite";
/** The query a /join link becomes (next.config.ts redirects). */
export const INVITE_PARAM = "invite";

export type InviteStatus = "open" | "used-up" | "expired" | "unknown";
export type Invite = { code: string; status: InviteStatus; claimed?: boolean };

const STATUSES: InviteStatus[] = ["open", "used-up", "expired", "unknown"];
const CHANGED = "myrtle-invite-changed";

/** The invite kept in this browser, or null. Pure on its input. */
export function parseInvite(raw: string | null): Invite | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<Invite>;
    if (typeof v.code !== "string" || !STATUSES.includes(v.status as never))
      return null;
    return {
      code: v.code,
      status: v.status as InviteStatus,
      claimed: v.claimed === true,
    };
  } catch {
    return null;
  }
}

/** A code as the database keeps it: trimmed, upper case, letters and digits. */
export function cleanCode(code: string): string | null {
  const c = code.trim().toUpperCase();
  return /^[A-Z0-9]{4,32}$/.test(c) ? c : null;
}

export function readInvite(): Invite | null {
  try {
    return parseInvite(localStorage.getItem(INVITE_KEY));
  } catch {
    return null;
  }
}

function writeInvite(v: Invite) {
  try {
    localStorage.setItem(INVITE_KEY, JSON.stringify(v));
  } catch {
    // Private mode: the invite lasts this page only.
  }
  window.dispatchEvent(new Event(CHANGED));
}

function hasSession(): boolean {
  try {
    return localStorage.getItem(SESSION_KEY) !== null;
  } catch {
    return false;
  }
}

/**
 * Whether sign-in shows on this browser: open to all, or an open invite
 * kept here, or a session already here (so a reader can always sign out).
 */
export function signInHere(): boolean {
  if (!ACCOUNTS) return false;
  if (accountsOpen) return true;
  return readInvite()?.status === "open" || hasSession();
}

function subscribe(fn: () => void) {
  window.addEventListener(CHANGED, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(CHANGED, fn);
    window.removeEventListener("storage", fn);
  };
}

/** signInHere() for React; the server (and first paint) says open-to-all only. */
export function useSignInHere(): boolean {
  return useSyncExternalStore(subscribe, signInHere, () => accountsOpen);
}

/** The invite kept here, for the Account section's line. */
export function useInvite(): Invite | null {
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(INVITE_KEY);
      } catch {
        return null;
      }
    },
    () => null,
  );
  return parseInvite(raw);
}

async function rpc(fn: string, body: object, token?: string) {
  if (!ACCOUNTS) throw new Error("Accounts are off");
  const r = await fetch(`${ACCOUNTS.url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: ACCOUNTS.key,
      Authorization: `Bearer ${token ?? ACCOUNTS.key}`,
    },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${fn}: ${r.status}`);
  const v = (await r.json()) as unknown;
  return STATUSES.includes(v as InviteStatus) ? (v as InviteStatus) : null;
}

/**
 * A /join link's code, taken from the address on any page: checked, kept,
 * and taken out of the address. A code already open here isn't asked again.
 */
export async function takeInviteFromUrl(): Promise<void> {
  if (!ACCOUNTS || accountsOpen) return;
  const url = new URL(window.location.href);
  const raw = url.searchParams.get(INVITE_PARAM);
  if (raw === null) return;
  url.searchParams.delete(INVITE_PARAM);
  history.replaceState(history.state, "", url);
  await tryInviteCode(raw);
}

/**
 * A code from a link or typed in the Account section: checked and kept.
 * Returns what the service said, or null when it couldn't be reached.
 */
export async function tryInviteCode(raw: string): Promise<InviteStatus | null> {
  const code = cleanCode(raw);
  if (!code) {
    writeInvite({ code: raw.trim().slice(0, 32), status: "unknown" });
    return "unknown";
  }
  const kept = readInvite();
  if (kept?.code === code && kept.status === "open") return "open";
  try {
    const status = (await rpc("check_invite", { code })) ?? "unknown";
    // An open invite already kept here isn't swapped for a dead one.
    if (status !== "open" && kept?.status === "open") return status;
    writeInvite({ code, status });
    return status;
  } catch {
    // Unreachable service: nothing kept, so the link can be opened again.
    return null;
  }
}

/** Once signed in, the account takes its place under the code, once. */
export async function claimInvite(token: string): Promise<void> {
  const kept = readInvite();
  if (!kept || kept.status !== "open" || kept.claimed) return;
  const status = await rpc("claim_invite", { code: kept.code }, token).catch(
    () => null,
  );
  if (status === "open") writeInvite({ ...kept, claimed: true });
}
