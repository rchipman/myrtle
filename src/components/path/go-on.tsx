"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "@/components/myrtle/nav-skeleton";
import { useRouter as useNextRouter } from "next/navigation";
import { useEffect, useRef, type MouseEvent } from "react";
import { buttonClass } from "@/components/myrtle/button";
import Link from "@/components/myrtle/link";
import { useJourney, type JourneyData } from "@/lib/progress/hooks";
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
