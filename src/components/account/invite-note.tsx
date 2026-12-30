"use client";
/**
 * The invite's note in the Account band (account-invite-codes,
 * mock A): a PANEL_INSET note with a ticket. Open: sign-in is open on this
 * browser, under the band's words, and the sign-in buttons follow as ever. Used up, ended or
 * unknown: says so plainly in place of the buttons, with a field for
 * another code built like the email-link field. Shows only after an invite
 * link was opened here, so a reader who never had one sees none of it.
 */
import { useState, type FormEvent } from "react";
import { Ticket } from "lucide-react";
import { Button } from "@/components/myrtle/button";
import { PANEL_INSET } from "@/lib/ui";
import { cn } from "@/lib/cn";
import {
  signInToCheck,
  tryInviteCode,
  type InviteStatus,
} from "@/lib/account/invite";

type Closed = Exclude<InviteStatus, "open">;

/** Each closed invite's title and what to do. */
export const INVITE_CLOSED: Record<Closed, { title: string; text: string }> = {
  "used-up": {
    title: "This invite has been used up.",
    text: "All of its places are taken, so sign-in stays closed on this browser. Everything in Myrtle works without an account. If whoever sent the link has a new code, you can use it here.",
  },
  expired: {
    title: "This invite has ended.",
    text: "Sign-in stays closed on this browser. Everything in Myrtle works without an account. If whoever sent the link has a new code, you can use it here.",
  },
  unknown: {
    title: "Myrtle doesn't know this invite code.",
    text: "Check the link you were sent, or ask whoever sent it. Everything in Myrtle works without an account.",
  },
};

function Note({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(PANEL_INSET, "flex items-start gap-3 px-4 py-3", className)}
    >
      <Ticket aria-hidden className="mt-0.5 size-4 shrink-0 text-ink" />
      {children}
    </div>
  );
}

export function InviteOpenNote() {
  return (
    <Note className="mt-(--space-4)">
      <p className="text-sm leading-relaxed text-ink">
        An invite opened sign-in on this browser. To sign in on another device
        too, open the same link there: it won&rsquo;t use up another place.
      </p>
    </Note>
  );
}

export function InviteClosedNote({ status }: { status: Closed }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const { title, text } = INVITE_CLOSED[status];
  async function submit(e: FormEvent) {
    e.preventDefault();
    // Too short to be a code: said here, not sent, as the email field does.
    if (code.trim().length < 4) {
      setMessage("Type the code from your invite first.");
      return;
    }
    setBusy(true);
    setMessage("");
    const got = await tryInviteCode(code);
    setBusy(false);
    // Open, the section redraws with sign-in; closed, its note changes.
    if (got === null)
      setMessage(
        "Myrtle couldn't reach the sign-in service. Check your connection and try again.",
      );
  }
  return (
    <>
      <Note>
        <div>
          <p className="text-sm leading-relaxed font-semibold text-ink">
            {title}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">{text}</p>
        </div>
      </Note>
      <form onSubmit={submit} className="mt-4" noValidate>
        <label htmlFor="invite-code" className="type-ui-label-s text-ink-muted">
          Invite code
        </label>
        <div className="mt-1 flex flex-wrap gap-3">
          <input
            id="invite-code"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="min-h-11 min-w-0 flex-1 basis-56 rounded-pill border border-rule-strong bg-page px-(--space-4) font-ui tracking-[0.08em] text-ink uppercase focus-visible:outline-2 focus-visible:outline-focus"
          />
          {/* Filled from the start, never faded while the field is empty: it
              is the panel's one action (Rob, 2026-12-28: "yes filled
              button"). */}
          <Button type="submit" className="w-full" disabled={busy}>
            Use this code
          </Button>
        </div>
      </form>
      <p role="status" className="mt-2 text-sm">
        {message}
      </p>
      {/* A reader whose account already holds an invite (a second device
          after the last place went): sign-in checks it, and signs out an
          account that holds none. */}
      <p className="mt-2 text-sm text-ink-muted">
        Already have an account?{" "}
        <button
          type="button"
          onClick={signInToCheck}
          className="link-underline cursor-pointer text-ink"
        >
          Sign in
        </button>
      </p>
    </>
  );
}
