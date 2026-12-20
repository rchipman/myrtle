"use client";
/**
 * The Account section of Settings (account-signin, 2026-12-20). Shown only
 * while accounts are on (lib/account/flag.ts); Myrtle never asks a reader to
 * sign in, and everything works signed out.
 *
 * Signed out: Sign in with Google, Facebook or Apple (account-signin-facebook,
 * -apple: one row, Google filled, Facebook and Apple outlined beside it), or
 * an email link for readers with none of them. Signed in: who you are, Sign out (this browser only), and Delete
 * my account, which asks twice, as Replace does under Your progress file.
 */
import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { Button } from "@/components/myrtle/button";
import Link from "@/components/myrtle/link";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";
import {
  deleteAccount,
  looksLikeEmail,
  sendEmailLink,
  signInWithApple,
  signInWithFacebook,
  signInWithGoogle,
  signOut,
  watchSession,
} from "@/lib/account/client";
import { onlyService } from "@/lib/account/service";
import { accountsOpen } from "@/lib/account/flag";
import { useInvite } from "@/lib/account/invite";
import { InviteClosedNote, InviteOpenNote } from "./invite-note";
import {
  syncLine,
  useSyncStatus,
  type SyncStatus,
} from "@/lib/account/sync-status";

type Message = { error: boolean; text: string } | null;

export function AccountPanel() {
  // undefined: not known yet (the client is loading)
  const [session, setSession] = useState<Session | null | undefined>();
  const [message, setMessage] = useState<Message>(null);
  const [busy, setBusy] = useState(false);
  const sync = useSyncStatus();
  // While sign-in is invite-only, the invite kept here decides what shows.
  const kept = useInvite();
  const invite = accountsOpen ? null : kept;

  useEffect(
    () =>
      watchSession((s, error, returned) => {
        setSession(s);
        if (error) setMessage({ error: true, text: error });
        // Coming back from Google, Facebook or an email link lands at the top of
        // Settings: bring the reader to this section, signed in or not.
        if (returned)
          requestAnimationFrame(() =>
            document.getElementById("account")?.scrollIntoView(),
          );
      }),
    [],
  );

  async function run(
    act: () => Promise<{ error: string } | null>,
    done?: string | (() => string),
  ) {
    setBusy(true);
    setMessage(null);
    const r = await act().catch(() => ({
      error:
        "Myrtle couldn't reach the sign-in service. Check your connection and try again.",
    }));
    setBusy(false);
    if (r) setMessage({ error: true, text: r.error });
    else if (done)
      setMessage({
        error: false,
        text: typeof done === "function" ? done() : done,
      });
    return !r;
  }

  return (
    <section
      id="account"
      aria-labelledby="account-h"
      aria-busy={session === undefined}
      className={cn(CARD, "scroll-mt-(--space-6) py-(--space-4)")}
    >
      <h2 id="account-h" className="type-ui-heading text-ink">
        Account
      </h2>
      <div className="mt-(--space-3) font-ui">
        {session === undefined ? (
          <AccountSkeleton />
        ) : session ? (
          <SignedIn
            email={session.user.email}
            provider={onlyService(session.user.app_metadata)}
            busy={busy}
            sync={sync}
            onSignOut={() => {
              // Save what's here to the account first, so nothing waits on
              // this browser for a reader who signs in next; say so if it
              // didn't reach the account.
              let saved = false;
              void run(
                async () => {
                  saved = await import("@/lib/account/sync")
                    .then((m) =>
                      m
                        .syncNow()
                        .then((s) => s.state === "saved" && !m.unsaved()),
                    )
                    .catch(() => false);
                  return signOut();
                },
                () =>
                  saved
                    ? "You're signed out on this browser."
                    : "You're signed out on this browser. Your newest progress hadn't reached your account yet, so it stays here; sign in again to save it.",
              );
            }}
            onDelete={() =>
              run(
                deleteAccount,
                "Your account is deleted, with everything it kept.",
              )
            }
          />
        ) : invite && invite.status !== "open" && !invite.returning ? (
          <InviteClosedNote status={invite.status} />
        ) : (
          <>
            {invite?.status === "open" && <InviteOpenNote />}
            <SignedOut
              busy={busy}
              onGoogle={() => void run(signInWithGoogle)}
              onFacebook={() => void run(signInWithFacebook)}
              onApple={() => void run(signInWithApple)}
              onEmail={(email) =>
                run(
                  () => sendEmailLink(email),
                  `We sent a sign-in link to ${email.trim()}. Open it in this browser to finish.`,
                )
              }
            />
          </>
        )}
        <p
          role={message?.error ? "alert" : "status"}
          className={cn("mt-4 text-sm", message?.error && "font-semibold")}
        >
          {message?.text}
        </p>
      </div>
    </section>
  );
}

/**
 * The section in one state, with buttons that do nothing, for
 * /tfl/design-system: it needs no Supabase, so it shows while accounts are off.
 */
export function AccountSpecimen({
  state,
}: {
  state: "out" | "in" | "confirm";
}) {
  const none = () => {};
  const never = () => Promise.resolve(false);
  return (
    <section className={cn(CARD, "py-(--space-4)")}>
      <h3 className="type-ui-heading text-ink">Account</h3>
      <div className="mt-(--space-3) font-ui">
        {state === "out" ? (
          <SignedOut
            busy={false}
            onGoogle={none}
            onFacebook={none}
            onApple={none}
            onEmail={never}
          />
        ) : (
          <SignedIn
            email="ruth@example.org"
            busy={false}
            sync={{ state: "saved", at: Date.UTC(2027, 1, 18, 16, 12) }}
            onSignOut={none}
            onDelete={never}
            confirming={state === "confirm"}
          />
        )}
      </div>
    </section>
  );
}

/** The signed-out shape while the client loads, so nothing jumps. */
function AccountSkeleton() {
  return (
    <div aria-hidden className="animate-pulse motion-reduce:animate-none">
      <div className="h-4 w-4/5 rounded bg-surface-sunken" />
      <div className="mt-2 h-4 w-3/5 rounded bg-surface-sunken" />
      <div className="mt-4 h-11 w-56 rounded-pill bg-surface-sunken" />
    </div>
  );
}

function SignedOut({
  busy,
  onGoogle,
  onFacebook,
  onApple,
  onEmail,
}: {
  busy: boolean;
  onGoogle: () => void;
  onFacebook: () => void;
  onApple: () => void;
  onEmail: (email: string) => Promise<boolean>;
}) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (await onEmail(email)) setSent(true);
  }
  return (
    <>
      <p className="text-sm leading-relaxed text-ink-muted">
        You never need an account: everything in Myrtle works without one.
        Signed in, your progress, notes and settings follow you to every device
        you sign in on.
      </p>
      {/* One row of equal pills, stacking on a narrow card: Google filled,
          Facebook outlined beside it, so the page keeps one primary. */}
      <div className="mt-4 flex flex-wrap gap-3 *:min-w-0 *:flex-[1_1_12.5rem]">
        <Button onClick={onGoogle} disabled={busy}>
          <GoogleMark />
          <span>Sign in with Google</span>
        </Button>
        <Button variant="secondary" onClick={onFacebook} disabled={busy}>
          <FacebookMark />
          <span>Sign in with Facebook</span>
        </Button>
        <Button variant="secondary" onClick={onApple} disabled={busy}>
          <AppleMark />
          <span>Sign in with Apple</span>
        </Button>
      </div>
      {/* Mock A: a plain "or" rule, then the email link with a quiet
          button, never a second outlined pill (RULES, Buttons). */}
      <p
        aria-hidden
        className="mt-5 flex items-center gap-3 type-ui-label-s text-ink-muted before:h-px before:flex-1 before:bg-rule after:h-px after:flex-1 after:bg-rule"
      >
        or
      </p>
      <form onSubmit={submit} className="mt-3" noValidate>
        <label
          htmlFor="account-email"
          className="type-ui-label-s text-ink-muted"
        >
          Sign in with a link by email
        </label>
        <div className="mt-1 flex flex-wrap gap-3">
          <input
            id="account-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setSent(false);
            }}
            placeholder="you@example.com"
            className="min-h-11 min-w-0 flex-1 basis-56 rounded-lg border border-rule bg-page px-3 font-ui text-ink focus-visible:outline-2 focus-visible:outline-focus"
          />
          <Button
            type="submit"
            variant="quiet"
            disabled={busy || sent || !looksLikeEmail(email)}
          >
            Email me a link
          </Button>
        </div>
      </form>
      <p className="mt-4 text-sm text-ink-muted">
        An account keeps your email address and when your account was made, and
        your name if you use Google or Facebook. Whichever of Google, Facebook
        or Apple you use learns that you use Myrtle. Accounts are for readers 13
        and over.{" "}
        <Link href="/privacy" className="link-underline text-ink">
          How we look after it
        </Link>{" "}
        &middot;{" "}
        <Link href="/terms" className="link-underline text-ink">
          Terms
        </Link>
      </p>
    </>
  );
}

function SignedIn({
  email,
  provider,
  busy,
  onSignOut,
  onDelete,
  confirming = false,
  sync,
}: {
  email?: string;
  /** How they signed in: "google", "facebook", "email". */
  provider?: string;
  busy: boolean;
  onSignOut: () => void;
  onDelete: () => Promise<boolean>;
  /** Opens on the second ask (the design-system specimen). */
  confirming?: boolean;
  /** Where account sync stands (account-sync). */
  sync: SyncStatus;
}) {
  const [confirm, setConfirm] = useState(confirming);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm leading-relaxed">
          Signed in
          {email ? (
            <>
              {" "}
              as <strong className="font-semibold">{email}</strong>
            </>
          ) : null}
          {withService(provider)}.
        </p>
        {/* One filled button at a time: the confirm's own while it asks. */}
        {!confirm && (
          <Button onClick={onSignOut} disabled={busy}>
            Sign out
          </Button>
        )}
      </div>
      <p
        role="status"
        className={cn(
          "mt-1 text-sm text-ink-muted",
          sync.state === "refused" && "font-semibold text-ink",
        )}
      >
        {syncLine(sync)}
      </p>
      {confirm ? (
        <div
          role="region"
          aria-label="Confirm delete"
          className="mt-4 border-t border-rule pt-4"
        >
          <p className="text-sm font-semibold">
            Delete your account and everything it keeps? This can&apos;t be
            undone. Your progress in this browser stays.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              disabled={busy}
              onClick={() => void onDelete().then(() => setConfirm(false))}
            >
              Yes, delete my account
            </Button>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              Back
            </Button>
          </div>
        </div>
      ) : (
        /* Mock A: its own row with a plain link, so it can't be taken for
           Sign out; it asks again before anything goes. */
        <div className="mt-4 border-t border-rule pt-4">
          <button
            type="button"
            onClick={() => setConfirm(true)}
            className="link-underline min-h-11 text-sm font-semibold text-ink"
          >
            Delete my account
          </button>
          <p className="text-sm text-ink-muted">
            Deletes your account and everything we keep for it, at once.
            What&apos;s in this browser stays.
          </p>
        </div>
      )}
    </>
  );
}

const PROVIDER_NAME: Record<string, string> = {
  google: "Google",
  facebook: "Facebook",
  apple: "Apple",
};

/** " with Google" for a service sign-in; nothing for an email link. */
function withService(provider?: string) {
  const name = provider ? PROVIDER_NAME[provider] : undefined;
  return name ? ` with ${name}` : "";
}

/** Google's G, one ink colour (the interface is monochrome). */
function GoogleMark() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      fill="currentColor"
    >
      <path d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.65 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.68 3.7 14.55 2.7 12 2.7 6.92 2.7 2.8 6.82 2.8 11.9S6.92 21.1 12 21.1c5.3 0 8.82-3.73 8.82-8.98 0-.6-.07-1.06-.15-1.52z" />
    </svg>
  );
}

/** Facebook's f, one ink colour like Google's G; our own mark, no Meta file. */
function FacebookMark() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      fill="currentColor"
    >
      <path d="M13.5 21.9v-7.4h2.5l.4-2.9h-2.9V9.8c0-.8.2-1.4 1.4-1.4h1.6V5.8c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.1H7.8v2.9h2.6v7.4" />
    </svg>
  );
}

/** Apple's mark, one ink colour like the others; our own, no Apple file. */
function AppleMark() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      fill="currentColor"
    >
      <path d="M16.37 12.6c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.64.8-3.33.8-.69 0-1.74-.78-2.87-.76-1.47.02-2.83.86-3.59 2.18-1.53 2.66-.39 6.6 1.1 8.75.73 1.05 1.6 2.24 2.73 2.2 1.1-.04 1.51-.71 2.84-.71 1.32 0 1.7.71 2.86.69 1.18-.02 1.93-1.07 2.65-2.13.84-1.22 1.18-2.4 1.2-2.46-.03-.01-2.3-.88-2.32-3.5zM14.2 6.13c.6-.73 1.01-1.75.9-2.76-.87.04-1.92.58-2.55 1.31-.56.65-1.05 1.68-.92 2.68.97.07 1.96-.5 2.57-1.23z" />
    </svg>
  );
}
