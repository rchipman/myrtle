"use client";
/**
 * My Journey's Weavings shelf (dive-folio-look, mock C): every deep dive's
 * weaving at the stage it has reached, on the same panel and item recipe as
 * the Passports shelf (cover, name, count, one button). It sits above
 * Passports: a dive takes more time than a path, though less than a book.
 * A weaving is never greyed; it shows what is woven so far.
 */
import { ArrowRight } from "lucide-react";
import Link from "@/components/myrtle/link";
import { buttonClass } from "@/components/myrtle/button";
import {
  DiveWeaving,
  useWeavingStanding,
} from "@/components/deep-dive/dive-weaving";
import type { WeavingView } from "@/lib/content/dive-weaving";
import { useProgress } from "@/lib/progress/hooks";
import { weavingStanding } from "@/lib/progress/weaving";
import { cn } from "@/lib/cn";
import { CARD } from "@/lib/ui";

export function WeavingShelf({ weavings }: { weavings: WeavingView[] }) {
  const state = useProgress();
  const sittings = (f: WeavingView) =>
    state ? weavingStanding(state, f).done : 0;
  const woven = weavings.reduce((n, f) => n + sittings(f), 0);
  const done = weavings.filter((f) => sittings(f) === f.sittings.length).length;
  const summary =
    woven === 0
      ? `${weavings.length} deep ${weavings.length === 1 ? "dive" : "dives"}, each woven a band at a time as you read`
      : [
          done && `${done} finished`,
          `${woven} ${woven === 1 ? "sitting" : "sittings"} in all`,
        ]
          .filter(Boolean)
          .join(" · ");

  return (
    <section
      aria-labelledby="weavings"
      className={cn(CARD, "mt-6 px-5 pt-5 pb-6 sm:px-6")}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="weavings" className="font-ui text-lg font-medium">
          Weavings
        </h2>
        <Link
          href="/deep-dives"
          className="font-ui text-sm text-ink-muted underline underline-offset-4 hover:text-ink"
        >
          All deep dives
        </Link>
      </div>
      <p className="mt-1 font-ui text-sm text-ink-muted">{summary}</p>
      <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-8">
        {weavings.map((f) => (
          <ShelfWeaving key={f.id} view={f} />
        ))}
      </ul>
    </section>
  );
}

function ShelfWeaving({ view }: { view: WeavingView }) {
  const standing = useWeavingStanding(view);
  const base = `/deep-dives/${view.id}`;
  const started = !!standing?.begun;
  const status = !standing
    ? `${view.sittings.length} sittings`
    : standing.diamond
      ? "Award earned"
      : standing.offLoom
        ? "Finished"
        : started
          ? `${standing.done} of ${standing.total} sittings`
          : `${standing.total} sittings`;
  const cta = standing?.offLoom ? "Read again" : started ? "Continue" : "Start";
  const href = started && standing?.next ? `${base}/${standing.next}` : base;
  return (
    <li className="flex flex-col items-center">
      <Link href={base} className="block w-32" tabIndex={-1} aria-hidden>
        <DiveWeaving view={view} standing={standing} />
      </Link>
      <span className="mt-3 mb-2 block max-w-32 text-center font-ui text-xs leading-snug">
        <span className="block font-medium text-ink">{view.name}</span>
        <span className="block text-ink-muted">{status}</span>
      </span>
      <Link
        href={href}
        aria-label={`${cta}: ${view.name}`}
        className={cn(
          "group mt-auto gap-1",
          buttonClass(
            started && !standing?.offLoom ? "primary" : "secondary",
            "sm",
          ),
        )}
      >
        {cta}
        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
      </Link>
    </li>
  );
}
