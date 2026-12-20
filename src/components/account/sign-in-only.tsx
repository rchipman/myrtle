"use client";
/**
 * Shows its children only on a browser where sign-in shows: open to every
 * reader, or opened here by an invite code (account-invite-codes). The server
 * and first paint follow the open-to-all switch, so a static page can carry
 * both versions and the browser picks. Elsewhere `otherwise` shows.
 */
import type { ReactNode } from "react";
import { useSignInHere } from "@/lib/account/invite";

export function SignInOnly({
  children,
  otherwise = null,
}: {
  children: ReactNode;
  otherwise?: ReactNode;
}) {
  return useSignInHere() ? children : otherwise;
}
