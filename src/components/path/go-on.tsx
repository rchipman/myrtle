"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "@/components/myrtle/nav-skeleton";
import { useRouter as useNextRouter } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type ReactNode,
} from "react";
import type { SessionProgress } from "@/lib/progress/path";
import { usePathProgress } from "./path-context";
import { stampWaits, useSlidesLeft } from "./slides-left";
import { readerMode } from "@/lib/progress/rules";
import { buttonClass } from "@/components/myrtle/button";
import Link from "@/components/myrtle/link";
import {
  useJourney,
  useProgress,
  type JourneyData,
} from "@/lib/progress/hooks";
import { peekTravel, reducedMotion, startTravel } from "@/lib/path-travel";
import { holdView } from "@/lib/held-page";

export type GoOn = {
  /** This stop and the next, by id, and where the board is. */
  from: string;
  to: { id: string; n: number; title: string; minutes: number };
  boardHref: string;
};

/** The way on is a quiet link while the stop's stamp still waits. */
const useWayOnVariant = () =>
  stampWaits(useSlidesLeft()) ? "quiet" : "primary";

/**
 * The stop's last button. It starts the move to the next stop: the Path board
 * opens under the deck, and once it is drawn the deck slides down off it
 * (PathJourney reads the flag; lib/held-page.ts keeps the deck on screen).
 * With reduced motion the deck just gives way to the board. Quiet while the
 * stop still has slides to read for its stamp: the way back to them is the
 * filled button then (stamp-slide.tsx).
 */
export function GoOnButton({ go }: { go: GoOn }) {
  const variant = useWayOnVariant();
  const router = useRouter();
  const nextRouter = useNextRouter();
  /** The page being left on the move, from the tap until it goes. */
  const leaving = useRef<HTMLElement | null>(null);
  const boardAt = useRef(go.boardHref);
  const top = useRef(0);
  // The board is fetched while the reader reflects, so it is there soon
  // after the tap, never a loading page between
  // (path-step-transition-settle); a phone has no hover to ask earlier.
  useEffect(() => router.prefetch(go.boardHref), [router, go.boardHref]);
  // A layout effect: it goes before this page is hidden, in the same frame
  // the board is put in, so there is no frame without either.
  useLayoutEffect(
    () => () => {
      if (leaving.current && peekTravel()) {
        holdView([leaving.current], boardAt.current, top.current);
      }
      // a stop kept aside and brought back (browser Back) takes taps again
      leaving.current = null;
    },
    [],
  );
  const start = (e: MouseEvent<HTMLButtonElement>) => {
    // a second tap before the board is here goes nowhere twice
    if (leaving.current) return;
    // Without storage the board couldn't know where to go: go straight there.
    if (!startTravel({ from: go.from, to: go.to.id }))
      return router.push(`/path/${go.to.id}`);
    // the card and the picture behind it
    const page = e.currentTarget.closest(".focus-card")?.parentElement;
    if (reducedMotion() || !page) return router.push(go.boardHref);
    leaving.current = page;
    top.current = page.getBoundingClientRect().top;
    // Next's own push: the deck stays until the board is ready, never a
    // skeleton between (path-step-transition-settle)
    nextRouter.push(go.boardHref);
  };
  return (
    <button
      type="button"
      onClick={start}
      // the stop's narrator carries on through it (stop-narrator.tsx)
      data-go-on={go.to.id}
      onPointerEnter={() => router.prefetch(go.boardHref)}
      className={`${buttonClass(variant)} whitespace-nowrap`}
    >
      <span>
        On to step {go.to.n}
        <span className="max-sm:sr-only">
          : {go.to.title} · {go.to.minutes} min
        </span>
      </span>
      <ArrowRight aria-hidden className="size-4" />
    </button>
  );
}

/** The last stop of a path: the way out of it. */
export function FinishButton({ href }: { href: string }) {
  const variant = useWayOnVariant();
  return (
    <Link href={href} className={`${buttonClass(variant)} whitespace-nowrap`}>
      Finish the path
      <ArrowRight aria-hidden className="size-4" />
    </Link>
  );
}

/**
 * An idea named in the stamp line, linked to its step in the deck. A plain
 * anchor, as from-deck's "Skip to the reflection": the deck follows
 * hashchange, which next/link's in-page navigation never fires.
 */
const stepLink = (title: string, href: string) => (
  <a key={href} href={href} className="link-underline hover:text-ink">
    {title}
  </a>
);

/** "A", "A and B", "A, B and C", as nodes. */
function andList(items: ReactNode[]): ReactNode[] {
  return items.flatMap((x, i) =>
    i === 0 ? [x] : [i === items.length - 1 ? " and " : ", ", x],
  );
}

/**
 * The words for what a stop still needs before its gilt stamp (the ink one
 * is given on the stamp slide), or null when it is gilt. The rule is
 * pathProgress's (each idea read and its card won by its questions);
 * `ideas` are the stop's ideas in deck order, each
 * reached at #read-N, and its card at #check-N.
 */
export function stampLeft(
  row: Pick<SessionProgress, "gilt" | "toRead" | "collected"> | undefined,
  ideas: { id: string; title: string; card: boolean }[],
): ReactNode | null {
  if (!row || row.gilt) return null;
  const toRead = ideas.flatMap((k, i) =>
    row.toRead.includes(k.id) ? [{ ...k, n: i + 1 }] : [],
  );
  const toWin = ideas.flatMap((k, i) =>
    k.card && !row.collected.includes(k.id) ? [{ ...k, n: i + 1 }] : [],
  );
  if (toRead.length === 0 && toWin.length === 0) return null;
  // What's left comes first, its step a tap away (mock A): "Read A and win
  // its card to stamp this stop." Every idea left to read has its card left
  // too (the usual case), so each is named once: "Read A and B, and win
  // their cards"; a card alone left: "Win the card for A".
  const unread = new Set(toRead.map((k) => k.id));
  const cardsOfUnread =
    toRead.length > 0 &&
    toRead.every((k) => k.card && toWin.some((w) => w.id === k.id));
  const winElse = cardsOfUnread
    ? toWin.filter((k) => !unread.has(k.id))
    : toWin;
  const read = toRead.length > 0 && (
    <>
      Read {andList(toRead.map((k) => stepLink(k.title, `#read-${k.n}`)))}
      {cardsOfUnread &&
        (toRead.length === 1 ? " and win its card" : ", and win their cards")}
    </>
  );
  const win = winElse.length > 0 && (
    <>
      {read ? ", and win" : "Win"} the card{winElse.length > 1 ? "s" : ""} for{" "}
      {andList(winElse.map((k) => stepLink(k.title, `#check-${k.n}`)))}
    </>
  );
  return (
    <>
      {read}
      {win} to gild this step&rsquo;s stamp.
    </>
  );
}

/**
 * Under the stamp slide's stamp: a quiet line when it is not gilt yet,
 * naming what's left and linking to its step. "On to stop N" still moves on
 * (reflect-stamp-whats-left). Nothing before the records load.
 */
export function StampLeftLine({
  session,
  ideas,
}: {
  session: string;
  ideas: { id: string; title: string; card: boolean }[];
}) {
  const p = usePathProgress();
  const progress = useProgress();
  const left = useSlidesLeft();
  const row = p?.sessions.find((s) => s.id === session);
  const words = stampLeft(row, ideas);
  // one ask at a time: the slides for the ink stamp come first
  if (stampWaits(left)) return null;
  // Only a Scholar is asked for the gilt; an Explorer's ink stamp is whole,
  // and the invitation to answer comes once, at the path's first questions.
  if (!words || !progress || readerMode(progress) !== "scholar") return null;
  return (
    <p
      data-stamp-left
      className="mt-(--space-6) type-ui-caption text-pretty text-ink-muted"
    >
      {words}
    </p>
  );
}

/** Under the reflection: a review waiting, offered, never in the way. */
export function ReviewFirstLink({ data }: { data: JourneyData }) {
  const j = useJourney(data);
  if (!j || j.pending.length === 0) return null;
  return (
    <p className="mt-(--space-6) type-ui-caption text-ink-muted">
      <Link href="/journey/review" className="link-underline hover:text-ink">
        Review your cards first
      </Link>
    </p>
  );
}
