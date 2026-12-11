"use client";

import Image from "next/image";
import Link from "next/link";
import { ArtSwap } from "@/components/myrtle/art-swap";
import { ButtonLink } from "@/components/myrtle/button";
import { Flower } from "@/components/myrtle/brand";
import { MetaBar } from "@/components/myrtle/meta-bar";
import { CardBack } from "@/components/myrtle/card-back";
import type { PathDeckCard } from "@/lib/content/card-back";

import { usePath, usePathProgress } from "@/components/path/path-context";
import type { CSSProperties } from "react";
import type { BookArtImage } from "@/lib/content/schema";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";

/**
 * Where the guided path starts, or where the reader is on it, worked out from
 * their reading and collected cards (so exploring counts too). Before the
 * browser's progress is in, it shows the start.
 */
const DEEP = {
  "--flower-line": "#3a2a14",
  "--flower-heart": "#3a2a14",
} as CSSProperties;

export function PathCard({
  painting,
  deck = {},
  award,
}: {
  painting?: BookArtImage;
  /** Each session's cards, by session id (lib/content/card-back.ts pathDeck). */
  deck?: Record<string, PathDeckCard[]>;
  /** The path-complete award's title, when the path has one. */
  award?: string;
}) {
  const path = usePath();
  const p = usePathProgress();
  const sessions = path?.sessions ?? [];
  const total = sessions.length;
  const current = p?.current ?? (p?.finished ? null : { n: 1 });
  const session = current ? sessions[current.n - 1] : undefined;
  const started = !!p?.started;

  const overline = !path
    ? "The path"
    : p?.finished
      ? "The path · Walked"
      : `The path · ${started ? "Continue" : "Begin"}`;
  const title = !path
    ? "Start the story"
    : p?.finished
      ? "The whole story, walked"
      : started && current
        ? `Continue: Step ${current.n}`
        : "Start the story";
  const caption = !path
    ? "The guided steps open soon; for now, begin with the books."
    : p?.finished
      ? `All ${total} steps done. Every one stays open to read again.`
      : session &&
        [
          `Step ${current!.n} of ${total}`,
          session.title,
          started
            ? `${p!.percent}% of the path`
            : `about ${session.minutes} minutes`,
        ].join(" · ");
  // this step's cards: face up once earned, face down and faded until then
  // (Rob, 2026-12-10)
  const cards = session ? (deck[session.id] ?? []) : [];
  const earned = new Set(
    p?.sessions.find((s) => s.id === session?.id)?.collected ?? [],
  );
  const href = !path ? "/read" : session ? `/path/${session.id}` : "/path";

  return (
    <section
      id="path"
      aria-labelledby="path-title"
      className={cn(CARD, "flex scroll-mt-6 flex-col")}
    >
      {/* the Whole Story's own painting, openly licensed (the painted scene
          went with the Pro art, Rob 2026-12-09) */}
      {painting && (
        <figure className="-mx-2 -mt-2">
          <div className="scene-band relative aspect-[3/1] w-full overflow-hidden">
            <ArtSwap img={painting}>
              {(pic, paired) => (
                <Image
                  src={pic.src}
                  alt={pic.alt}
                  fill
                  sizes="(min-width: 64rem) 36rem, 100vw"
                  loading={paired ? "lazy" : undefined}
                  className="object-cover"
                  style={{
                    objectPosition: `${(pic.focus?.[0] ?? 0.5) * 100}% ${(pic.focus?.[1] ?? 0.5) * 100}%`,
                  }}
                />
              )}
            </ArtSwap>
          </div>
          <figcaption className="mx-2 mt-(--space-1) truncate type-ui-caption text-ink-muted">
            <ArtSwap img={painting}>{(pic) => pic.title}</ArtSwap>
          </figcaption>
        </figure>
      )}
      <p className="mt-(--space-3) type-kicker text-ink">{overline}</p>
      <h2 id="path-title" className="mt-(--space-1) type-headline-s">
        {title}
      </h2>
      {caption && (
        <p className="mt-(--space-1) type-ui-caption text-ink-muted">
          {caption}
        </p>
      )}
      {cards.length > 0 && (
        <>
          <p className="mt-(--space-4) type-ui-caption text-ink-muted tabular-nums">
            Cards on this step ·{" "}
            {cards.filter((c) => earned.has(c.idea)).length} of {cards.length}
          </p>
          <MetaBar
            value={cards.filter((c) => earned.has(c.idea)).length}
            max={cards.length}
          />
          <ul className="mt-(--space-2) flex gap-(--space-3) overflow-x-auto pb-1">
            {cards.map((c) => (
              <li key={c.idea} className="shrink-0">
                {earned.has(c.idea) ? (
                  <span className="flex aspect-[5/7] w-28 flex-col overflow-hidden rounded-md border border-gilt/70 bg-surface-raised p-1.5 shadow-raised">
                    {c.image && (
                      // w-28 less the p-1.5 either side
                      <Image
                        src={c.image}
                        alt=""
                        width={100}
                        height={100}
                        className="aspect-square w-full rounded-sm object-cover"
                      />
                    )}
                    <span className="mt-1 line-clamp-3 font-reading text-[0.7rem] leading-tight">
                      {c.title}
                    </span>
                  </span>
                ) : (
                  <span title="Not earned yet">
                    <CardBack back={c.back} width={112} faded />
                    <span className="sr-only">
                      A card from {c.back.name}, not earned yet
                    </span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {award && path && !p?.finished && (
        <div className="mt-(--space-4) flex items-center gap-(--space-3) border-t border-rule pt-(--space-3)">
          <span
            aria-hidden
            className="grid size-11 shrink-0 place-items-center rounded-full border border-dashed border-rule-strong opacity-60 grayscale"
          >
            <svg viewBox="-26 -26 52 52" className="size-6" style={DEEP}>
              <Flower detail={false} />
            </svg>
          </span>
          <p className="type-ui-caption text-ink-muted">
            Walk all {total} steps to earn{" "}
            <span className="text-ink">{award}</span>
          </p>
        </div>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-x-(--space-4) gap-y-(--space-2) pt-(--space-5)">
        <ButtonLink href={href} variant="secondary">
          {p?.finished ? "See the path" : started ? "Continue" : "Begin"}{" "}
          <span aria-hidden>→</span>
        </ButtonLink>
        {path && !p?.finished && (
          <Link
            href="/path"
            className="type-ui-caption text-ink-muted underline decoration-rule-strong underline-offset-4 hover:text-ink hover:decoration-ink"
          >
            All {total} steps
          </Link>
        )}
      </div>
    </section>
  );
}
