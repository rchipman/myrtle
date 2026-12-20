"use client";
/**
 * Where account sync stands, for the Account section (account-sync). Its own
 * small module so Settings can show it without loading the sync itself.
 */
import { useSyncExternalStore } from "react";

export type SyncStatus =
  | { state: "off" }
  | { state: "syncing" }
  | { state: "saved"; at: number }
  | { state: "offline" }
  | { state: "refused"; message: string };

let status: SyncStatus = { state: "off" };
const listeners = new Set<() => void>();

export const currentStatus = (): SyncStatus => status;

export function setStatus(s: SyncStatus) {
  status = s;
  for (const l of listeners) l();
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
    () => status,
  );
}

/** The status in a sentence. */
export function syncLine(s: SyncStatus): string {
  switch (s.state) {
    case "saved":
      return `Your progress and settings are saved to this account, last at ${new Date(
        s.at,
      ).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })}. Signing out leaves them in this browser too.`;
    case "syncing":
      return "Saving your progress and settings to this account…";
    case "offline":
      return "You're offline. Your progress stays in this browser and saves to your account when you're back.";
    case "refused":
      return s.message;
    default:
      return "Signing out leaves your progress in this browser.";
  }
}
