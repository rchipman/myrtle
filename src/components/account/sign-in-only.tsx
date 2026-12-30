"use client";
/**
 * Shows its children only on a browser where sign-in shows: open to every
 * reader, or opened here by an invite code (account-invite-codes). The server
 * and first paint follow the open-to-all switch, then the browser picks. What
 * an account keeps isn't hidden this way: Privacy and Terms say it to everyone
 * once accounts are set up (privacy-page-names-sign-in).
 */
import type { ReactNode } from "react";
import { useSignInHere } from "@/lib/account/invite";

export function SignInOnly({ children }: { children: ReactNode }) {
  return useSignInHere() ? children : null;
}
