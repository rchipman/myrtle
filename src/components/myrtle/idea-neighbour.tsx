import Image from "@/components/myrtle/media-image";
import Link from "@/components/myrtle/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { BookArtImage } from "@/lib/content/schema";
import { stripEmphasis } from "@/lib/emphasis";
import { cn } from "@/lib/cn";
import { ArtSwap } from "./art-swap";
import { PANEL_RAISED } from "@/lib/ui";

/**
 * The previous or next idea at the foot of an idea page (Rob, 2026-12-08:
 * "this needs help"): its painting, where it falls in the book, its title and
 * one line of what it is about, the whole card one link.
 */
export function IdeaNeighbour({
  dir,
  href,
  overline,
  title,
  summary,
  art,
}: {
  dir: "prev" | "next";
  href: string;
  overline: string;
  title: string;
  summary?: string;
  art?: BookArtImage;
}) {
  const Arrow = dir === "prev" ? ArrowLeft : ArrowRight;
  return (
    <Link
      href={href}
      rel={dir}
      prefetch={dir === "next" ? "auto" : undefined}
      className={cn(
        cn(
          PANEL_RAISED,
          "group flex items-center gap-(--space-4) p-(--space-4) transition duration-200 hover:shadow-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none sm:p-(--space-5)",
        ),
        dir === "next" && "flex-row-reverse text-right",
      )}
    >
      {/* The way to go, on the outer edge, as a button would show it. */}
      <span
        aria-hidden
        className="grid size-10 shrink-0 place-items-center rounded-full border border-rule-strong text-ink transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-page motion-reduce:transition-none"
      >
        <Arrow
          className={cn(
            "size-4 transition-transform motion-reduce:transition-none",
            dir === "prev"
              ? "group-hover:-translate-x-0.5"
              : "group-hover:translate-x-0.5",
          )}
        />
      </span>
      <span
        aria-hidden
        className="relative aspect-[4/5] w-16 shrink-0 self-start overflow-hidden rounded-sm border border-rule bg-surface-sunken sm:w-20"
      >
        {art && (
          <ArtSwap img={art}>
            {(pic) => {
              const [fx, fy] = pic.focus ?? [0.5, 0.5];
              return (
                <Image
                  src={pic.src}
                  alt=""
                  fill
                  sizes="5rem"
                  style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
                  className="object-cover"
                />
              );
            }}
          </ArtSwap>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-1">
        <span className="type-kicker text-ink">{overline}</span>
        {/* Underlined like every link in the text, so the card reads as one
            (Rob, 2026-12-09: the plain card didn't "feel like links"). */}
        <span className="font-read text-read-1 leading-read-tight font-medium text-balance text-ink underline decoration-rule-strong decoration-1 underline-offset-4 transition-colors group-hover:decoration-ink motion-reduce:transition-none">
          {title}
        </span>
        {summary && (
          <span className="line-clamp-2 font-read text-sm leading-snug text-pretty text-ink-muted">
            {stripEmphasis(summary)}
          </span>
        )}
      </span>
    </Link>
  );
}
