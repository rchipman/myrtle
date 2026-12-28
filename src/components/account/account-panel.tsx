"use client";
/**
 * The Account band at the top of Settings (account-band-top, Rob's mock B,
 * 2026-12-27). Shown only while accounts are on (lib/account/flag.ts); Myrtle
 * never asks a reader to sign in, and everything works signed out.
 *
 * The reader's medallion and what an account does on the left; on the right,
 * signed out, Continue with Google (filled), any other service outlined under
 * it, then an email link; signed in, Sign out. Delete my account asks in
 * place. The progress file is the band's foot, the way to carry a journey
 * without an account (`file`, from journey-view.tsx).
 */
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { Mail } from "lucide-react";
import { Button } from "@/components/myrtle/button";
import Image from "@/components/myrtle/media-image";
import Link from "@/components/myrtle/link";
import { Portrait } from "@/components/myrtle/portrait";
import { KICKER, PANEL_INSET, PANEL_RAISED } from "@/lib/ui";
import { cn } from "@/lib/cn";
import {
  deleteAccount,
  sendEmailLink,
  signInWith,
  signOut,
  watchSession,
} from "@/lib/account/client";
import {
  onlyService,
  orList,
  SERVICE_NAME,
  shownServices,
  type Provider,
} from "@/lib/account/service";
import { accountsOpen } from "@/lib/account/flag";
import { useInvite } from "@/lib/account/invite";
import { LEVELS } from "@/lib/progress/levels";
import { InviteClosedNote, InviteOpenNote } from "./invite-note";
import {
  syncLine,
  useSyncStatus,
  type SyncStatus,
} from "@/lib/account/sync-status";
import googleG from "./google-g.png";

type Message = { error: boolean; text: string } | null;

export function AccountPanel({
  portrait,
  stored,
  file,
}: {
  /** The reader's portrait (usePortrait). */
  portrait: string;
  /** Whether this browser holds a session, before the client has loaded. */
  stored: boolean;
  /** The progress file's row, told whether a reader is signed in. */
  file: (signedIn: boolean) => ReactNode;
}) {
  // undefined: not known yet (the client is loading)
  const [session, setSession] = useState<Session | null | undefined>();
  const [message, setMessage] = useState<Message>(null);
  const [busy, setBusy] = useState(false);
  const sync = useSyncStatus();
  // While sign-in is invite-only, the invite kept here decides what shows.
  const kept = useInvite();
  const invite = accountsOpen ? null : kept;
  const loading = session === undefined;
  // Until the client answers, the band stands as this browser's storage says,
  // so nothing jumps.
  const signedIn = loading ? stored : session !== null;

  useEffect(
    () =>
      watchSession((s, error, returned) => {
        setSession(s);
        if (error) setMessage({ error: true, text: error });
        // Coming back from Google, Apple or an email link lands at the top of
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

  const note = (
    <p
      role={message?.error ? "alert" : "status"}
      className={cn(
        "text-sm",
        message?.error && "font-semibold",
        // no gap while there is nothing to say
        !message && "-mt-(--space-3)",
      )}
    >
      {message?.text}
    </p>
  );

  if (signedIn)
    return (
      <SignedIn
        id="account"
        portrait={portrait}
        email={session?.user.email}
        provider={session ? onlyService(session.user.app_metadata) : undefined}
        busy={busy || loading}
        sync={sync}
        note={note}
        file={file(true)}
        onSignOut={() => {
          // Save what's here to the account first, so nothing waits on
          // this browser for a reader who signs in next; say so if it
          // didn't reach the account.
          let saved = false;
          void run(
            async () => {
              saved = await import("@/lib/account/sync")
                .then((m) =>
                  m.syncNow().then((s) => s.state === "saved" && !m.unsaved()),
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
    );

  const closed =
    invite && invite.status !== "open" && !invite.returning
      ? invite.status
      : null;
  return (
    <SignedOut
      id="account"
      portrait={portrait}
      busy={busy}
      note={note}
      file={file(false)}
      invited={invite?.status === "open"}
      closed={closed && <InviteClosedNote status={closed} />}
      onService={(p) => void run(() => signInWith(p))}
      onEmail={(email) =>
        run(
          () => sendEmailLink(email),
          `We sent a sign-in link to ${email.trim()}. Open it in this browser to finish.`,
        )
      }
    />
  );
}

/**
 * The band in one state, with buttons that do nothing, for
 * /tfl/design-system: it needs no Supabase, so it shows while accounts are off.
 */
export function AccountSpecimen({
  state,
}: {
  state: "out" | "in" | "confirm" | "invited" | "used-up";
}) {
  const none = () => {};
  const never = () => Promise.resolve(false);
  const portrait = LEVELS[0].portraits[0];
  return state !== "in" && state !== "confirm" ? (
    <SignedOut
      portrait={portrait}
      busy={false}
      invited={state === "invited"}
      closed={state === "used-up" && <InviteClosedNote status="used-up" />}
      onService={none}
      onEmail={never}
    />
  ) : (
    <SignedIn
      portrait={portrait}
      email="ruth@example.org"
      provider="google"
      busy={false}
      sync={{ state: "saved", at: Date.UTC(2027, 1, 18, 16, 12) }}
      onSignOut={none}
      onDelete={never}
      key={state}
      confirming={state === "confirm"}
    />
  );
}

/**
 * The band's frame: who and what on the left, the actions on the right behind
 * a rule, `foot` rows across the bottom. By its own width, so it stacks on a
 * phone and in the design system's narrow columns alike.
 */
function Band({
  id,
  portrait,
  title,
  copy,
  side,
  foot,
}: {
  id?: string;
  portrait: string;
  title: string;
  copy: ReactNode;
  side: ReactNode;
  foot?: ReactNode;
}) {
  const h = useId();
  return (
    <section
      id={id}
      aria-labelledby={h}
      className={cn(
        PANEL_RAISED,
        "@container max-w-[54.5rem] scroll-mt-(--space-6) font-ui",
      )}
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-(--space-5) p-(--space-5) @3xl:grid-cols-[minmax(0,1fr)_19rem] @3xl:gap-x-(--space-6) @3xl:p-(--space-6)">
        <div>
          <div className="flex items-center gap-(--space-4)">
            <span className="flex shrink-0 rounded-full ring-[1.5px] ring-ink">
              <Portrait
                id={portrait}
                size={80}
                variant="medallion"
                alt=""
                className="size-14! @3xl:size-20!"
              />
            </span>
            <div className="min-w-0">
              <p className={KICKER}>Your account</p>
              <h2 id={h} className="mt-(--space-1) type-headline-s text-ink">
                {title}
              </h2>
            </div>
          </div>
          {copy}
        </div>
        <div className="flex flex-col gap-(--space-3) @3xl:border-l @3xl:border-rule @3xl:pl-(--space-6)">
          {side}
        </div>
        {foot}
      </div>
    </section>
  );
}

/** A row across the band's foot, under a rule. */
export const BAND_FOOT =
  "col-span-full border-t border-rule pt-(--space-4) scroll-mt-(--space-6)";

const COPY = "mt-(--space-4) max-w-[34rem] type-ui-body text-ink-muted";
const FINE = "type-ui-caption text-ink-muted";

function SignedOut({
  id,
  portrait,
  busy,
  invited = false,
  closed,
  note,
  file,
  onService,
  onEmail,
}: {
  id?: string;
  portrait: string;
  busy: boolean;
  /** An invite opened sign-in on this browser. */
  invited?: boolean;
  /** A dead invite's note, in place of the ways to sign in. */
  closed?: ReactNode;
  note?: ReactNode;
  file?: ReactNode;
  onService: (p: Provider) => void;
  onEmail: (email: string) => Promise<boolean>;
}) {
  const field = useId();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [first, ...others] = shownServices();
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (await onEmail(email)) setSent(true);
  }
  return (
    <Band
      id={id}
      portrait={portrait}
      title="Keep your journey on every device"
      copy={
        <div className={COPY}>
          <p>
            Right now your journey lives only in this browser.{" "}
            {closed ? "With an account" : "Sign in and"} it goes with you to
            your phone, a tablet or another computer.
          </p>
          <p className="mt-(--space-2)">
            <strong className="font-medium text-ink">You never have to.</strong>{" "}
            All of Myrtle works without an account.
          </p>
          {invited && <InviteOpenNote />}
          {!closed && (
            <p className={cn(FINE, "mt-(--space-4)")}>
              For readers 13 and over. {serviceLine()}
              <span className="whitespace-nowrap">
                <Link href="/privacy" className="link-underline text-ink">
                  What we keep
                </Link>{" "}
                &middot;{" "}
                <Link href="/terms" className="link-underline text-ink">
                  Terms
                </Link>
              </span>
            </p>
          )}
        </div>
      }
      side={
        closed ? (
          <div>{closed}</div>
        ) : (
          <>
            {first && (
              <Button
                className="w-full"
                onClick={() => onService(first)}
                disabled={busy}
              >
                <ServiceMark service={first} />
                <span>Continue with {SERVICE_NAME[first]}</span>
              </Button>
            )}
            {/* Any others outlined, sharing one row, so another service adds
                no height (Rob, 2026-12-27). */}
            {others.length > 0 && (
              <div className="flex flex-wrap gap-(--space-3) *:min-w-0 *:flex-1">
                {others.map((p) => (
                  <Button
                    key={p}
                    variant="secondary"
                    className="px-3"
                    onClick={() => onService(p)}
                    disabled={busy}
                  >
                    <ServiceMark service={p} />
                    <span>Continue with {SERVICE_NAME[p]}</span>
                  </Button>
                ))}
              </div>
            )}
            {first && (
              <p
                aria-hidden
                className="flex items-center gap-3 type-ui-caption text-ink-muted before:h-px before:flex-1 before:bg-rule after:h-px after:flex-1 after:bg-rule"
              >
                or
              </p>
            )}
            <form onSubmit={submit} noValidate>
              <label
                htmlFor={field}
                className="mb-(--space-2) block type-ui-label text-ink"
              >
                Email me a sign-in link
              </label>
              <input
                id={field}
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
                className="block min-h-11 w-full rounded-pill border border-rule-strong bg-page px-(--space-4) type-ui-body text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-focus"
              />
              <Button
                type="submit"
                variant={first ? "secondary" : "primary"}
                className="mt-(--space-2) w-full"
                disabled={busy || sent}
              >
                Send the link
              </Button>
            </form>
            {note}
            <p className={FINE}>
              No password. The link comes from myrtlebible.org and signs you in
              on this device.
            </p>
          </>
        )
      }
      foot={file}
    />
  );
}

/** What using a service tells it, and gives us; nothing with none on show. */
function serviceLine(): string {
  const shown = shownServices();
  if (!shown.length) return "";
  const names = orList(shown.map((p) => SERVICE_NAME[p]));
  return `${names} would learn that you use Myrtle${
    shown.includes("google") ? "; Google also gives us your name" : ""
  }. `;
}

function SignedIn({
  id,
  portrait,
  email,
  provider,
  busy,
  onSignOut,
  onDelete,
  confirming = false,
  sync,
  note,
  file,
}: {
  id?: string;
  portrait: string;
  email?: string;
  /** How they signed in: "google", "apple", "email". */
  provider?: string;
  busy: boolean;
  onSignOut: () => void;
  onDelete: () => Promise<boolean | undefined>;
  /** Opens on the ask (the design-system specimen). */
  confirming?: boolean;
  /** Where account sync stands (account-sync). */
  sync: SyncStatus;
  note?: ReactNode;
  file?: ReactNode;
}) {
  const [confirm, setConfirm] = useState(confirming);
  const ask = useRef<HTMLDivElement>(null);
  const open = useRef<HTMLButtonElement>(null);
  const service =
    provider === "google" || provider === "apple" ? provider : undefined;
  return (
    <Band
      id={id}
      portrait={portrait}
      title="You’re signed in"
      copy={
        <>
          <p className="mt-(--space-3) flex min-h-6 items-center gap-(--space-2) type-ui-body text-ink">
            {service ? (
              <ServiceMark service={service} />
            ) : provider === "email" ? (
              <Mail aria-hidden className="size-4 shrink-0" />
            ) : null}
            {service && (
              <span className="sr-only">With {SERVICE_NAME[service]}, as </span>
            )}
            <span className="min-w-0 break-words">{email}</span>
          </p>
          <p className={COPY}>
            Your journey goes with this account. Sign in the same way on another
            device to carry on there.
          </p>
        </>
      }
      side={
        <>
          {/* One filled button at a time: the ask's own while it asks. */}
          <Button
            variant={confirm ? "secondary" : "primary"}
            className="w-full"
            onClick={onSignOut}
            disabled={busy}
          >
            Sign out
          </Button>
          {/* Where the last save stands, and what signing out leaves here. */}
          <p
            role="status"
            className={cn(
              FINE,
              sync.state === "refused" && "font-semibold text-ink",
            )}
          >
            {syncLine(sync)}
          </p>
          {note}
        </>
      }
      foot={
        <>
          {file}
          <div className={BAND_FOOT}>
            {confirm ? (
              <p className="type-ui-label text-ink">Delete my account</p>
            ) : (
              <button
                ref={open}
                type="button"
                onClick={() => {
                  setConfirm(true);
                  requestAnimationFrame(() => ask.current?.focus());
                }}
                // not until the email shows whose account it is
                disabled={busy}
                className="-my-3 link-underline min-h-11 cursor-pointer type-ui-label text-ink disabled:cursor-not-allowed"
              >
                Delete my account
              </button>
            )}
            <p className={cn(FINE, "mt-(--space-1) max-w-xl")}>
              Deletes your account and everything saved with it, straight away.
              What&rsquo;s in this browser stays.
            </p>
            {confirm && (
              <div
                ref={ask}
                tabIndex={-1}
                role="group"
                aria-label="Delete my account"
                className={cn(
                  PANEL_INSET,
                  "mt-(--space-3) p-(--space-4) outline-none",
                )}
              >
                <p className="type-ui-body text-ink">
                  Delete your account for good? It can&rsquo;t be brought back.
                </p>
                <div className="mt-(--space-3) flex flex-wrap gap-(--space-3)">
                  <Button
                    disabled={busy}
                    onClick={() =>
                      void onDelete().then(() => setConfirm(false))
                    }
                  >
                    Delete my account
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setConfirm(false);
                      requestAnimationFrame(() => open.current?.focus());
                    }}
                  >
                    Keep it
                  </Button>
                </div>
              </div>
            )}
          </div>
        </>
      }
    />
  );
}

/**
 * A service's mark. Google's branding rules allow only its own colour G, on
 * white, never one ink, so it is the one colour in the interface: Google's
 * file (signin-assets.zip, 2026-12-28) drawn on a white disc.
 */
function ServiceMark({ service }: { service: Provider }) {
  return service === "google" ? (
    <Image
      src={googleG}
      alt=""
      width={24}
      height={24}
      unoptimized
      // with its button, never a gap where the G belongs
      loading="eager"
      className="size-6 shrink-0"
    />
  ) : (
    <AppleMark />
  );
}

/** Apple's mark, one ink colour, as Apple allows; our own, no Apple file. */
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
