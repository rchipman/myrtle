"use client";
/**
 * My Journey's Folios shelf (dive-folio-award, mock C): every deep dive's
 * folio at the stage it has reached, on the same panel and item recipe as
 * the Passports shelf (cover, name, count, one button). It sits above
 * Passports: a dive takes more time than a path, though less than a book.
 * A folio is never greyed; it shows what is drawn so far.
 */
import { ArrowRight } from "lucide-react";
import Link from "@/components/myrtle/link";
import { buttonClass } from "@/components/myrtle/button";
import { DiveFolio, useFolioStanding } from "@/components/deep-dive/dive-folio";
import type { FolioView } from "@/lib/content/dive-folio";
import { useProgress } from "@/lib/progress/hooks";
import { folioStanding } from "@/lib/progress/folio";
import { cn } from "@/lib/cn";
import { CARD } from "@/lib/ui";

export function FolioShelf({ folios }: { folios: FolioView[] }) {
  const state = useProgress();
  const sittings = (f: FolioView) => (state ? folioStanding(state, f).done : 0);
  const drawn = folios.reduce((n, f) => n + sittings(f), 0);
  const done = folios.filter((f) => sittings(f) === f.sittings.length).length;
  const summary =
    drawn === 0
      ? `${folios.length} deep ${folios.length === 1 ? "dive" : "dives"}, each a page drawn as you read`
      : [
          done && `${done} finished`,
          `${drawn} ${drawn === 1 ? "sitting" : "sittings"} in all`,
        ]
          .filter(Boolean)
          .join(" · ");

  return (
    <section
      aria-labelledby="folios"
      className={cn(CARD, "mt-6 px-5 pt-5 pb-6 sm:px-6")}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="folios" className="font-ui text-lg font-medium">
          Folios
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
        {folios.map((f) => (
          <ShelfFolio key={f.id} view={f} />
        ))}
      </ul>
    </section>
  );
}

function ShelfFolio({ view }: { view: FolioView }) {
  const standing = useFolioStanding(view);
  const base = `/deep-dives/${view.id}`;
  const started = !!standing?.begun;
  const status = !standing
    ? `${view.sittings.length} sittings`
    : standing.diamond
      ? "Award earned"
      : standing.gilt
        ? "Finished"
        : started
          ? `${standing.done} of ${standing.total} sittings`
          : `${standing.total} sittings`;
  const cta = standing?.gilt ? "Read again" : started ? "Continue" : "Start";
  const href = started && standing?.next ? `${base}/${standing.next}` : base;
  return (
    <li className="flex flex-col items-center">
      <Link href={base} className="block w-32" tabIndex={-1} aria-hidden>
        <DiveFolio view={view} standing={standing} sizes="112px" small />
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
            started && !standing?.gilt ? "primary" : "secondary",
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
