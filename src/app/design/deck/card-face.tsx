"use client";

import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { bookSketchSrc } from "@/components/myrtle/era-sketch";
import { Sprig } from "@/components/myrtle/ornament";
import { SpeechText } from "@/components/myrtle/speech-text";
import { VerseRule } from "@/components/myrtle/verse-rule";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { cn } from "@/lib/cn";

/**
 * The key-idea card's face at one fixed size (5:7), so it can share a flip
 * with the card back. Type scales with the card's width (1em = width / 15).
 * `onFit` reports whether everything fits. What does not fit scrolls inside
 * the card above a fixed foot, the myrtle sprig breaking a gilt rule (Rob,
 * 2026-12-11: type large enough to read matters more than never scrolling);
 * a chevron in the foot says there is more. The portrait stays put above
 * the text, and the kicker is the site's small-caps kicker. `showOverflow` rings such a card
 * red, for the fit check.
 *
 * The portrait sits in a gilt ring on a gilt rule that the ring breaks, with
 * no soft edge (Rob, 2026-12-11), and the book's sketch, the one on its
 * overview, shows faintly along the foot (hidden with AI art off).
 */
export function FixedFace({
  face,
  width,
  verse = true,
  onFit,
  showOverflow = false,
  scene = true,
  className,
}: {
  face: CardFaceDisplay;
  width: number;
  verse?: boolean;
  onFit?: (fits: boolean) => void;
  showOverflow?: boolean;
  /** Show the book's sketch faintly along the foot. */
  scene?: boolean;
  className?: string;
}) {
  const body = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    const ok = el.scrollHeight <= el.clientHeight + 1;
    setFits(ok);
    onFit?.(ok);
  }, [face, width, verse, onFit]);

  const art = Math.round(width * 0.22);
  return (
    <div
      className={cn(
        "relative flex aspect-[5/7] flex-col overflow-hidden rounded-md border bg-surface-raised text-ink shadow-raised",
        !fits && showOverflow
          ? "border-red-600 ring-2 ring-red-600"
          : "border-rule",
        className,
      )}
      style={{ width, fontSize: width / 15, padding: "0.9em 0.9em 0.75em" }}
    >
      {scene && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[30%] opacity-15 mix-blend-multiply ink:opacity-10 ink:mix-blend-screen [html[data-ai-art=off]_&]:hidden"
          style={{
            maskImage: "linear-gradient(to top, #000 35%, transparent)",
          }}
        >
          <Image
            src={bookSketchSrc(face.book)}
            alt=""
            fill
            sizes={`${width}px`}
            className="object-cover object-[center_60%]"
          />
        </div>
      )}
      {face.image && (
        <div className="relative mb-[0.5em] flex shrink-0 items-center gap-[0.35em]">
          <span className="h-px flex-1 bg-gilt/70" />
          <span
            className="relative shrink-0 overflow-hidden rounded-full"
            style={{
              width: art,
              height: art,
              border: "1px solid var(--gilt)",
              outline:
                "1px solid color-mix(in srgb, var(--gilt) 60%, transparent)",
              outlineOffset: 2,
            }}
          >
            <Image
              src={face.image.src}
              alt=""
              fill
              sizes={`${art}px`}
              className="object-cover"
            />
          </span>
          <span className="h-px flex-1 bg-gilt/70" />
        </div>
      )}
      <div
        ref={body}
        onScroll={(e) => {
          const el = e.currentTarget;
          setAtEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 2);
        }}
        className="relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain"
        style={{
          scrollbarWidth: "thin",
          scrollbarColor:
            "color-mix(in srgb, var(--gilt) 60%, transparent) transparent",
        }}
      >
        <p className="type-kicker text-ink" style={{ fontSize: "0.95em" }}>
          {face.bookTitle}
          {face.arcTitle && ` · ${face.arcTitle}`}
        </p>
        <h3 className="mt-[0.2em] font-reading text-[1.15em] leading-tight font-medium text-balance">
          {face.title}
        </h3>
        <p className="mt-[0.4em] font-reading text-[0.9em] leading-snug">
          {face.summary}
        </p>
        {verse && (
          <figure className="relative mt-[0.6em] pt-[0.6em]">
            <VerseRule small />
            <blockquote
              lang="en"
              className="read-scripture text-[0.9em] leading-snug italic"
            >
              <p>
                <SpeechText
                  text={face.verse.text}
                  segments={face.verse.segments}
                />
              </p>
            </blockquote>
          </figure>
        )}
      </div>
      <footer className="relative shrink-0 pt-[0.5em]">
        {verse && (
          <p className="pb-[0.35em] font-ui text-[0.68em] text-ink-muted">
            <cite className="font-semibold text-ink not-italic">
              {face.verse.refLabel}
            </cite>{" "}
            ({face.translation})
          </p>
        )}
        <div className="flex items-center gap-[0.3em] text-gilt">
          <span className="h-px flex-1 bg-gilt/70" />
          <Sprig className="h-[1em] w-[2.8em]" />
          <span className="h-px flex-1 bg-gilt/70" />
        </div>
        {!fits && !atEnd && (
          <ChevronDown
            aria-hidden
            className="absolute right-0 bottom-[0.9em] size-[0.9em] animate-bounce text-ink-muted motion-reduce:animate-none"
          />
        )}
      </footer>
    </div>
  );
}
