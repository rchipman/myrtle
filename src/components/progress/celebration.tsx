"use client";
import Link from "next/link";
import { MonitorSmartphone, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Bookmark } from "@/components/myrtle/bookmark";
import { Portrait, PortraitPlaceholder } from "@/components/myrtle/portrait";
import { useJourney, type JourneyData } from "@/lib/progress/hooks";
import { markSeen, progressIsSaved } from "@/lib/progress/store";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { nextMoment, type Moment } from "./moments";

/**
 * A short, quiet note when the reader reaches a new station, collects a card,
 * passes a milestone review or earns an award (wording in moments.ts).
 * Not a dialog: it sits at the bottom of the screen, is announced politely,
 * never takes focus and stays until dismissed. The station's portrait turns
 * from monochrome to color (instantly under reduced motion). Several at once
 * are shown one after another; a jump past several stations shows only the
 * furthest.
 */
export function Celebrations({ data }: { data: JourneyData }) {
  const j = useJourney(data);
  const moment = j
    ? nextMoment(j, j.progress.seen, data, { saved: progressIsSaved() })
    : null;
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-4 sm:justify-end sm:p-6"
    >
      {moment && <MomentCard key={moment.keys.join()} moment={moment} />}
    </div>
  );
}

function MomentCard({ moment }: { moment: Moment }) {
  const [revealed, setRevealed] = useState(false);
  const dismiss = () => markSeen(moment.keys);

  useEffect(() => {
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => setRevealed(true)),
    );
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") markSeen(moment.keys);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, [moment.keys]);

  return (
    <section
      aria-label={moment.overline}
      className={cn(
        CARD,
        "pointer-events-auto relative flex w-full max-w-sm items-center gap-4 pr-12 shadow-lift",
        "transition duration-300 motion-reduce:transition-none",
        revealed ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
      )}
    >
      <span className="flex w-16 shrink-0 justify-center">
        {moment.icon === "device" ? (
          <span className="flex size-16 items-center justify-center rounded-full border border-rule text-ink-muted">
            <MonitorSmartphone
              aria-hidden
              className="size-7"
              strokeWidth={1.5}
            />
          </span>
        ) : moment.bookmark ? (
          <Bookmark size="toast" label="" earned art={moment.bookmark.art} />
        ) : moment.portrait ? (
          <Portrait
            id={moment.portrait}
            size={64}
            variant="medallion"
            locked={!revealed}
            alt=""
          />
        ) : (
          <PortraitPlaceholder size={64} label={moment.placeholder} />
        )}
      </span>
      <span className="min-w-0">
        <span className="block type-ui-overline text-ink-muted">
          {moment.overline}
        </span>
        <span className="mt-0.5 block font-reading text-xl leading-tight">
          {moment.title}
        </span>
        <span className="mt-1 block font-ui text-sm text-ink-muted">
          {moment.text}
        </span>
        <Link
          href={moment.href}
          onClick={dismiss}
          className="mt-2 inline-block font-ui text-sm underline underline-offset-4"
        >
          {moment.linkLabel ?? "See your journey"}
        </Link>
      </span>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss"
        className="absolute top-2 right-2 inline-flex size-11 cursor-pointer items-center justify-center rounded-full text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
      >
        <X aria-hidden className="size-4" />
      </button>
    </section>
  );
}
