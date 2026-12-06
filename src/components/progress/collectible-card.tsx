import Image from "next/image";
import { VerseLink, VerseRule } from "@/components/myrtle/verse-rule";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CSSProperties } from "react";
import { Sprig } from "@/components/myrtle/ornament";
import { SpeechText } from "@/components/myrtle/speech-text";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { MAX_STRENGTH } from "@/lib/progress/milestones";
import { cn } from "@/lib/cn";

/**
 * The gilt edge: none at strength 0, then a little more gold with each review
 * the card came through. `--gilt` is the brand's only gold, so it stays thin.
 */
const GILT_SHARE = [0, 40, 70, 100];

function edge(strength: number): CSSProperties | undefined {
  const s = Math.max(0, Math.min(MAX_STRENGTH, Math.round(strength)));
  if (s === 0) return undefined;
  const share = GILT_SHARE[s];
  return {
    borderColor: `color-mix(in srgb, var(--gilt) ${share}%, var(--rule))`,
    boxShadow:
      s === MAX_STRENGTH
        ? "inset 0 0 0 1px color-mix(in srgb, var(--gilt) 45%, transparent)"
        : undefined,
  };
}

const HEADING = {
  h2: "h2",
  h3: "h3",
  h4: "h4",
} as const;

/**
 * A collectible card (docs/plans/card-collection.md).
 *
 * Collected, it shows its face: art (if any) as a faded medallion, book and
 * arc, title, summary and its verse in the scripture face, inside a gilt edge
 * that strengthens with each review (0–3). A card ready for practice carries a
 * quiet ink dot, never red. The title links to the idea and the link covers
 * the whole card, so a tap anywhere opens it.
 *
 * Not yet collected, it shows a quiet plain back with its title and an
 * invitation to answer the idea's questions, opening the idea in focus
 * reading (its cards, then its questions).
 */
export function CollectibleCard({
  face,
  collected,
  strength = 0,
  practice = false,
  heading = "h3",
  className,
}: {
  face: CardFaceDisplay;
  collected: boolean;
  strength?: number;
  practice?: boolean;
  heading?: keyof typeof HEADING;
  className?: string;
}) {
  const H = HEADING[heading];
  if (!collected)
    return (
      <article
        className={cn(
          "flex h-full flex-col items-center justify-center gap-2 rounded-md border border-dashed border-rule-strong bg-surface-sunken/40 px-5 py-6 text-center",
          className,
        )}
      >
        <Sprig className="opacity-60" />
        <H className="font-reading text-lg leading-snug text-ink-muted">
          {face.title}
          <span className="sr-only"> (not yet collected)</span>
        </H>
        <p className="font-ui text-xs text-ink-muted">
          Answer this idea&apos;s questions to collect it.
        </p>
        <Link
          href={`/read/${face.book}/open/${face.idea}`}
          className="mt-2 inline-flex min-h-10 items-center gap-1.5 rounded-pill border border-rule-strong px-4 font-ui text-sm text-ink transition-colors hover:border-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          Open the idea
          <ArrowRight aria-hidden className="size-3.5" />
          <span className="sr-only">: {face.title}</span>
        </Link>
      </article>
    );

  const s = Math.max(0, Math.min(MAX_STRENGTH, strength));
  return (
    <article
      style={edge(s)}
      className={cn(
        "group relative flex h-full flex-col rounded-md border border-rule bg-surface-raised p-(--space-5) shadow-raised transition duration-200 hover:shadow-lift motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none",
        "has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus",
        className,
      )}
    >
      {face.image && (
        <div className="relative mx-auto mb-4 size-24">
          <Image
            src={face.image.src}
            alt=""
            fill
            sizes="96px"
            className="object-cover"
            style={{
              maskImage:
                "radial-gradient(closest-side, #000 72%, transparent 100%)",
            }}
          />
        </div>
      )}
      <p className="type-ui-overline text-ink-muted">
        {face.bookTitle}
        {face.arcTitle && ` · ${face.arcTitle}`}
      </p>
      <H className="mt-1 font-reading text-xl leading-snug font-medium">
        <Link
          href={face.href}
          className="outline-none after:absolute after:inset-0 after:rounded-md after:content-['']"
        >
          {face.title}
        </Link>
      </H>
      <p className="mt-2 font-reading text-base leading-relaxed">
        {face.summary}
      </p>
      <figure className="relative mt-4 pt-4">
        <VerseRule small />
        <blockquote
          lang="en"
          className="read-scripture text-[1.0625rem] leading-relaxed text-ink italic"
        >
          <p>
            <SpeechText text={face.verse.text} segments={face.verse.segments} />
          </p>
        </blockquote>
        <figcaption className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-ui text-xs text-ink-muted">
          <span>
            <cite className="font-semibold text-ink not-italic">
              {face.verse.refLabel}
            </cite>{" "}
            ({face.translation})
          </span>
          {/* Above the card's own link, which covers the card. */}
          <VerseLink
            reference={face.verse.refLabel}
            className="relative z-10"
          />
        </figcaption>
      </figure>
      <p className="mt-auto flex items-center gap-3 pt-4 font-ui text-xs text-ink-muted">
        {practice && (
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-1.5 rounded-full bg-ink" />
            Ready for practice
          </span>
        )}
        <span className="sr-only">
          Collected. Strength {s} of {MAX_STRENGTH}.
        </span>
      </p>
    </article>
  );
}
