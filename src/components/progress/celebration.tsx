"use client";
import Link from "next/link";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { Portrait, PortraitPlaceholder } from "@/components/myrtle/portrait";
import { useJourney, type JourneyData } from "@/lib/progress/hooks";
import { pendingCelebrations } from "@/lib/progress/rules";
import { markSeen } from "@/lib/progress/store";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";

type Moment = {
  keys: string[];
  overline: string;
  title: string;
  text: string;
  portrait?: string;
  placeholder: string;
};

/**
 * A short, quiet note when the reader reaches a new station or earns an award.
 * Not a dialog: it sits at the bottom of the screen, is announced politely,
 * never takes focus and stays until dismissed. The station's portrait turns
 * from monochrome to color (instantly under reduced motion). Several at once
 * are shown one after another; a jump past several stations shows only the
 * furthest.
 */
export function Celebrations({ data }: { data: JourneyData }) {
  const j = useJourney(data);
  const moment = j ? nextMoment(j, data) : null;
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-4 sm:justify-end sm:p-6"
    >
      {moment && <MomentCard key={moment.keys.join()} moment={moment} />}
    </div>
  );
}

function nextMoment(
  j: NonNullable<ReturnType<typeof useJourney>>,
  data: JourneyData,
): Moment | null {
  const pending = pendingCelebrations(j, data.stations, j.progress.seen);
  if (pending.stations.length > 0) {
    const id = pending.stations[pending.stations.length - 1];
    const s = data.stations.find((x) => x.id === id)!;
    return {
      keys: pending.stations.map((x) => `station:${x}`),
      overline: `Station ${s.order} reached`,
      title: s.place,
      text: `${s.headline}. You travel on as a ${s.traveler}.`,
      portrait: s.portrait,
      placeholder: s.place,
    };
  }
  if (pending.awards.length > 0) {
    const a = data.awards.find((x) => x.id === pending.awards[0])!;
    return {
      keys: [`award:${a.id}`],
      overline: "New award",
      title: a.title,
      text: a.summary,
      placeholder: a.title,
    };
  }
  return null;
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
      <span className="shrink-0">
        {moment.portrait ? (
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
          href="/journey"
          onClick={dismiss}
          className="mt-2 inline-block font-ui text-sm underline underline-offset-4"
        >
          See your journey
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
