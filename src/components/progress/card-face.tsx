"use client";

import Image from "@/components/myrtle/media-image";
import Link from "@/components/myrtle/link";
import type { CSSProperties } from "react";
import { ChevronDown } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { bookSketchSrc } from "@/components/myrtle/era-sketch";
import { Sprig } from "@/components/myrtle/ornament";
import { ListenButton, type Listen } from "@/components/myrtle/quote-block";
import {
  TranslationSwitch,
  useTranslation,
} from "@/components/myrtle/translation-switch";
import { SpeechText } from "@/components/myrtle/speech-text";
import { VerseRule } from "@/components/myrtle/verse-rule";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { cn } from "@/lib/cn";
import type { Translation } from "@/lib/content/schema";
import type { SpeechSegment } from "@/lib/speech";

/**
 * A card's verse heard aloud and in the other translation (quoteExtras,
 * server-side; /api/cards/[book]), for the switch and the headphones in the foot.
 */
export type FaceExtras = {
  listen?: Listen;
  alt?: {
    translation: Translation;
    text: string;
    segments?: SpeechSegment[];
    listen?: Listen;
  };
};

/** A face carrying its own extras (the deck mock). */
export type DeckFace = CardFaceDisplay & FaceExtras;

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
 *
 * The foot carries the verse's headphones and a BSB/KJV switch (Rob,
 * 2026-12-11), following the reader's site-wide choice until flipped here.
 * A tap on either does not turn the card over.
 */
export function FixedFace({
  face,
  width,
  verse = true,
  onFit,
  showOverflow = false,
  scene = true,
  extras,
  link = false,
  heading: H = "h3",
  edge,
  className,
}: {
  face: DeckFace;
  width: number;
  verse?: boolean;
  onFit?: (fits: boolean) => void;
  showOverflow?: boolean;
  /** Show the book's sketch faintly along the foot. */
  scene?: boolean;
  /** The verse's audio and other translation, where the face lacks them. */
  extras?: FaceExtras;
  /** The title links to the idea (a tap elsewhere still turns the card). */
  link?: boolean;
  heading?: "h2" | "h3" | "h4";
  /** The gilt edge for the card's strength (CollectibleCard). */
  edge?: CSSProperties;
  className?: string;
}) {
  const body = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const global = useTranslation();
  const [pick, setPick] = useState<Translation | null>(null);
  const alt = face.alt ?? extras?.alt;
  const listen = face.listen ?? extras?.listen;
  const shown = alt ? (pick ?? global) : face.translation;
  const words =
    alt && shown === alt.translation
      ? alt
      : { ...face.verse, translation: face.translation, listen };
  // Measured again whenever the text reflows (the web font arriving, the
  // other translation), so the "more" chevron shows only on a card that
  // really scrolls.
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    const measure = () => {
      const ok = el.scrollHeight <= el.clientHeight + 2;
      setFits(ok);
      setAtEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 2);
      onFit?.(ok);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const c of el.children) ro.observe(c);
    let live = true;
    void document.fonts?.ready.then(() => live && measure());
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [face, width, verse, onFit, shown]);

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
      style={{
        ...edge,
        width,
        fontSize: width / 15,
        padding: "0.9em 0.9em 0.75em",
      }}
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
        data-card-body
        onScroll={(e) => {
          const el = e.currentTarget;
          setAtEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 2);
        }}
        className="relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain"
        // a small card (a stack, a fan) shows no bar: it isn't read there
        // (Rob, 2026-12-20: "small cards that are stacked shouldnt show the
        // scroll bar")
        style={{
          scrollbarWidth: width < 200 ? "none" : "thin",
          scrollbarColor:
            "color-mix(in srgb, var(--gilt) 60%, transparent) transparent",
        }}
      >
        {/* The arc alone: the verse's reference and the deck's back name the
            book (Rob, 2026-12-11). Beyond cards have no arc: their era. */}
        <p
          className="type-kicker leading-tight text-ink"
          style={{ fontSize: "0.95em" }}
        >
          {face.arcTitle ?? face.bookTitle}
        </p>
        <H className="mt-[0.2em] font-reading text-[1.15em] leading-tight font-medium text-balance">
          {link ? (
            <Link
              href={face.href}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              className="decoration-gilt underline-offset-[0.2em] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {face.title}
            </Link>
          ) : (
            face.title
          )}
        </H>
        <p className="mt-[0.4em] font-reading text-[0.9em] leading-snug">
          {face.summary}
        </p>
        {verse && (
          <figure className="relative mt-[0.6em] pt-[0.6em]">
            <VerseRule small fluid />
            <blockquote
              lang="en"
              className="read-scripture text-[0.9em] leading-snug italic"
            >
              <p>
                <SpeechText text={words.text} segments={words.segments} />
              </p>
            </blockquote>
          </figure>
        )}
      </div>
      <footer className="relative shrink-0 pt-[0.5em]">
        {verse && (
          <div
            className="flex items-center gap-[0.4em] pb-[0.35em] font-ui text-[0.68em] text-ink-muted"
            // the controls work without turning the card over
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <cite className="font-semibold text-ink not-italic">
              {face.verse.refLabel}
            </cite>
            {!alt && <span>({face.translation})</span>}
            {words.listen && (
              <ListenButton
                key={shown}
                compact
                listen={words.listen}
                label={face.verse.refLabel}
              />
            )}
            {alt && (
              <TranslationSwitch
                fluid
                label={`Translation for ${face.verse.refLabel}`}
                value={shown}
                onChange={setPick}
                className="ml-auto"
              />
            )}
          </div>
        )}
        <div className="flex items-center gap-[0.3em] text-gilt">
          <span className="h-px flex-1 bg-gilt/70" />
          <Sprig className="h-[1em] w-[2.8em]" />
          <span className="h-px flex-1 bg-gilt/70" />
        </div>
        {!fits && !atEnd && (
          <ChevronDown
            aria-hidden
            className="absolute -top-[0.9em] left-1/2 -ml-[0.55em] size-[1.1em] animate-bounce rounded-full bg-surface-raised p-[0.1em] text-ink-muted shadow-sm motion-reduce:animate-none"
          />
        )}
      </footer>
    </div>
  );
}
