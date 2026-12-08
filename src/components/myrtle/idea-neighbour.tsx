import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { BookArtImage } from "@/lib/content/schema";
import { stripEmphasis } from "@/lib/emphasis";
import { cn } from "@/lib/cn";
import { ArtSwap } from "./art-swap";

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
      className={cn(
        "group flex min-h-28 items-stretch overflow-hidden rounded-xl border border-rule bg-surface-raised/70 transition-colors hover:border-ink-muted hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        dir === "next" && "flex-row-reverse text-right",
      )}
    >
      <span
        aria-hidden
        className="relative w-24 shrink-0 overflow-hidden bg-surface-sunken sm:w-32"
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
                  sizes="8rem"
                  style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
                  className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                />
              );
            }}
          </ArtSwap>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-4 py-3">
        <span
          className={cn(
            "flex items-center gap-1.5 type-ui-overline text-ink-muted",
            dir === "next" && "justify-end",
          )}
        >
          {dir === "prev" && (
            <Arrow
              aria-hidden
              className="size-3.5 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none"
            />
          )}
          {overline}
          {dir === "next" && (
            <Arrow
              aria-hidden
              className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
            />
          )}
        </span>
        <span className="font-read text-read-1 leading-read-tight font-medium text-balance text-ink">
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
