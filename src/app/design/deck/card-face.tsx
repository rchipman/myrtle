"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import { SpeechText } from "@/components/myrtle/speech-text";
import { VerseRule } from "@/components/myrtle/verse-rule";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { cn } from "@/lib/cn";

/**
 * The key-idea card's face at one fixed size (5:7), so it can share a flip
 * with the card back. Type scales with the card's width (1em = width / 18).
 * `onFit` reports whether everything fits; in the mock an overflowing card
 * gets a red edge.
 */
export function FixedFace({
  face,
  width,
  verse = true,
  onFit,
  showOverflow = true,
  className,
}: {
  face: CardFaceDisplay;
  width: number;
  verse?: boolean;
  onFit?: (fits: boolean) => void;
  showOverflow?: boolean;
  className?: string;
}) {
  const body = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(true);
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    const ok = el.scrollHeight <= el.clientHeight + 1;
    setFits(ok);
    onFit?.(ok);
  }, [face, width, verse, onFit]);

  const art = Math.round(width * 0.26);
  return (
    <div
      className={cn(
        "relative flex aspect-[5/7] flex-col overflow-hidden rounded-md border bg-surface-raised text-ink shadow-raised",
        !fits && showOverflow
          ? "border-red-600 ring-2 ring-red-600"
          : "border-rule",
        className,
      )}
      style={{ width, fontSize: width / 18, padding: "1.1em 1.1em 0.9em" }}
    >
      <div ref={body} className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {face.image && (
          <div
            className="relative mx-auto mb-[0.5em] shrink-0"
            style={{ width: art, height: art }}
          >
            <Image
              src={face.image.src}
              alt=""
              fill
              sizes={`${art}px`}
              className="object-cover"
              style={{
                maskImage:
                  "radial-gradient(closest-side, #000 72%, transparent 100%)",
              }}
            />
          </div>
        )}
        <p className="font-ui text-[0.62em] font-semibold tracking-wide uppercase">
          {face.bookTitle}
          {face.arcTitle && ` · ${face.arcTitle}`}
        </p>
        <h3 className="mt-[0.2em] font-reading text-[1.2em] leading-tight font-medium text-balance">
          {face.title}
        </h3>
        <p className="mt-[0.4em] font-reading text-[0.86em] leading-snug">
          {face.summary}
        </p>
        {verse && (
          <figure className="relative mt-[0.6em] pt-[0.6em]">
            <VerseRule small />
            <blockquote
              lang="en"
              className="read-scripture text-[0.86em] leading-snug italic"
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
      {verse && (
        <p className="shrink-0 pt-[0.4em] font-ui text-[0.6em] text-ink-muted">
          <cite className="font-semibold text-ink not-italic">
            {face.verse.refLabel}
          </cite>{" "}
          ({face.translation})
        </p>
      )}
    </div>
  );
}
