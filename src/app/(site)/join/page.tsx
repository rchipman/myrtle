import type { Metadata } from "next";
import { JoinForward } from "./join-forward";

export const metadata: Metadata = {
  title: "Join",
  robots: { index: false },
};

/**
 * An invite link, /join?code=ABC (account-invite-codes), goes on to the
 * Account section of Settings as ?invite=ABC, where AccountSync checks it.
 * A page, not a redirect in next.config: a redirect carries `code` along,
 * and `code` is what sign-in itself comes back with.
 */
export default function Page() {
  return <JoinForward />;
}
