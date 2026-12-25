"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "@/components/myrtle/nav-skeleton";
import { useRouter as useNextRouter } from "next/navigation";
import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import type { SessionProgress } from "@/lib/progress/path";
import { usePathProgress } from "./path-context";
import { useSlidesLeft } from "./slides-left";
import type { UnreadSlide } from "@/lib/progress/slide-reads";
import { readerMode } from "@/lib/progress/rules";
import { buttonClass } from "@/components/myrtle/button";
import Link from "@/components/myrtle/link";
import {
  useJourney,
  useProgress,
  type JourneyData,
} from "@/lib/progress/hooks";
import { reducedMotion, startTravel, takeTravel } from "@/lib/path-travel";

export type GoOn = {
  /** This stop and the next, by id, and where the board is. */
  from: string;
  to: { id: string; n: number; title: string; minutes: number };
  boardHref: string;
};

/** How long the deck takes to slide down. */
const DOWN_MS = 420;

/**
 * Reflect's main button. It starts the move to the next stop: the deck slides
 * down, then the Path board takes over (PathJourney reads the flag). With
 * reduced motion the deck just gives way to the board.
 */
export function GoOnButton({ go }: { go: GoOn }) {
  const router = useRouter();
  const nextRouter = useNextRouter();
  const sliding = useRef<Animation | null>(null);
  // Leaving (or the router keeping this stop aside): the deck comes back up.
  const timer = useRef(0);
  // The board is fetched while the reader reflects, so it is there the
  // moment the deck is down, never a loading page between
  // (path-step-transition-settle); a phone has no hover to ask earlier.
  useEffect(() => router.prefetch(go.boardHref), [router, go.boardHref]);
  useEffect(
    () => () => {
      sliding.current?.cancel();
      // a stop kept aside and brought back (browser Back) takes taps again
      sliding.current = null;
      // left mid-slide: the move never happened, so no board may act on it
      if (timer.current) {
        window.clearTimeout(timer.current);
        timer.current = 0;
        takeTravel();
      }
    },
    [],
  );
  const start = (e: MouseEvent<HTMLButtonElement>) => {
    // a second tap while the deck slides down goes nowhere twice
    if (sliding.current) return;
    // Without storage the board couldn't know where to go: go straight there.
    if (!startTravel({ from: go.from, to: go.to.id }))
      return router.push(`/path/${go.to.id}`);
    const deck = e.currentTarget.closest<HTMLElement>(".focus-card");
    if (reducedMotion() || !deck) return router.push(go.boardHref);
    sliding.current = deck.animate(
      [{ translate: "0 0" }, { translate: "0 110%" }],
      {
        duration: DOWN_MS,
        easing: "cubic-bezier(.5,0,.75,0)",
        fill: "forwards",
      },
    );
    timer.current = window.setTimeout(() => {
      timer.current = 0;
      // Next's own push: with the deck down the stop's backdrop holds
      // until the board is ready, never a skeleton between
      // (path-step-transition-settle)
      nextRouter.push(go.boardHref);
    }, DOWN_MS);
  };
  return (
    <button
      type="button"
      onClick={start}
      // the stop's narrator carries on through it (stop-narrator.tsx)
      data-go-on={go.to.id}
      onPointerEnter={() => router.prefetch(go.boardHref)}
      className={`${buttonClass()} whitespace-nowrap`}
    >
      <span>
        On to stop {go.to.n}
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
  return (
    <Link href={href} className={`${buttonClass()} whitespace-nowrap`}>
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
 * is given on reaching Reflect), or null when it is gilt. The rule is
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
      {win} to gild this stop&rsquo;s stamp.
    </>
  );
}

/**
 * Above the way on: a quiet line when this stop isn't stamped yet, naming
 * what's left and linking to its step. "On to stop N" still moves on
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
  if (row && !row.complete && left?.unread.length) return null;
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

/**
 * The words for the slides a stop still asks for before its ink stamp, the
 * first one a tap away, or null when none are left
 * (stamp-needs-every-slide-read). What is done is counted, never what is
 * left (RULES.md): "Read Genesis 6:5–6 to stamp this stop.", "3 of 16
 * slides read. Read on from Genesis 6:5–6 to stamp this stop."
 */
export function slidesLeft(
  unread: UnreadSlide[],
  asked: number,
  go: (step: number, slide: number) => void,
): ReactNode | null {
  const first = unread[0];
  if (!first) return null;
  // a button, not a #hash: the deck turns to the slide inside its step
  const link = (
    <button
      type="button"
      onClick={() => go(first.step, first.slide)}
      className="link-underline hover:text-ink"
    >
      {first.name}
    </button>
  );
  return unread.length === 1 ? (
    <>Read {link} to stamp this stop.</>
  ) : (
    <>
      {asked - unread.length} of {asked} slides read. Read on from {link} to
      stamp this stop.
    </>
  );
}

/**
 * At the top of Reflect, in sight at any width, while the stop has no
 * stamp and slides it asks for are
 * unread: one quiet line naming them, the first a tap away. On to stop N
 * still moves on. A stamped stop shows nothing; nothing before the records
 * load.
 */
export function SlidesLeftLine({ session }: { session: string }) {
  const left = useSlidesLeft();
  const p = usePathProgress();
  const row = [...(p?.sessions ?? []), ...(p?.sideStops ?? [])].find(
    (s) => s.id === session,
  );
  const words =
    left &&
    row &&
    !row.complete &&
    slidesLeft(left.unread, left.asked, left.go);
  if (!words) return null;
  return (
    <p
      data-stamp-left
      data-slides-left
      className="mb-(--space-4) type-ui-caption text-pretty text-ink-muted"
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
