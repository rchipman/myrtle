"use client";

import Image from "@/components/myrtle/media-image";
import Link from "@/components/myrtle/link";
import { ArtSwap } from "@/components/myrtle/art-swap";
import { ButtonLink } from "@/components/myrtle/button";

import { usePath, usePathProgress } from "@/components/path/path-context";
import { PathCardPassport } from "@/components/path/path-card-passport";
import { PathStamp } from "@/components/passport/awards";
import { StepStamp } from "@/components/path/step-stamp";
import type { BookArtImage } from "@/lib/content/schema";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";

/**
 * Where the guided path starts, or where the reader is on it, worked out from
 * their reading and collected cards (so exploring counts too). Before the
 * browser's progress is in, it shows the start.
 */
export function PathCard({
  painting,
  stepPaintings,
  award,
}: {
  /** The path's own picture: shown before the reader starts, and for a step with none. */
  painting?: BookArtImage;
  /** Each step's own picture by step id: the card shows the step it points at. */
  stepPaintings?: Record<string, BookArtImage>;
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
  // the picture follows the step the card points at, so it never repeats the
  // book's painting on the Reading card beside it (Rob, 2026-12-15)
  const shownPainting =
    (started && session && stepPaintings?.[session.id]) || painting;
  const href = !path ? "/read" : session ? `/path/${session.id}` : "/path";

  return (
    <section
      id="path"
      aria-labelledby="path-title"
      className={cn(CARD, "flex scroll-mt-6 flex-col")}
    >
      {/* the Whole Story's own painting, openly licensed (the painted scene
          went with the Pro art, Rob 2026-12-09) */}
      {shownPainting && (
        <figure className="-mx-2 -mt-2">
          <div className="scene-band relative aspect-[3/1] w-full overflow-hidden">
            <ArtSwap img={shownPainting}>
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
            <ArtSwap img={shownPainting}>{(pic) => pic.title}</ArtSwap>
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
      {/* the path's passport and the stamp this step gives, in place of
          the step's cards (Rob, 2026-12-13: mock C, "a small passport that
          opens"); the cards stay on My Journey and the Cards page */}
      {path && !p?.finished && (
        <div className="mt-(--space-4) flex items-center gap-(--space-4)">
          <PathCardPassport path={path} tilt={-2} />
          <StepStamp step={session?.id} />
        </div>
      )}
      {award && path && !p?.finished && (
        <div className="mt-(--space-4) flex items-center gap-(--space-3) border-t border-rule pt-(--space-3)">
          <span aria-hidden className="shrink-0 opacity-60">
            <PathStamp
              id="home-path-award"
              name={path.title}
              ink="#a59d8c"
              size={72}
            />
          </span>
          <p className="type-ui-caption text-ink-muted">
            Walk all {total} steps to stamp the back page:{" "}
            <span className="text-ink">{path.title}, path complete</span>
          </p>
        </div>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-x-(--space-4) gap-y-(--space-2) pt-(--space-5)">
        <ButtonLink href={href}>
          {p?.finished ? "See the path" : started ? "Continue" : "Begin"}{" "}
          <span aria-hidden>→</span>
        </ButtonLink>
        {path && !p?.finished && (
          <Link
            href="/path"
            className="type-ui-caption text-ink-muted link-underline hover:text-ink"
          >
            All {total} steps
          </Link>
        )}
      </div>
    </section>
  );
}
