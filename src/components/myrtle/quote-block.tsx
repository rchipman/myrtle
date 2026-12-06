"use client";

import { useState } from "react";
import { BookOpen } from "lucide-react";
import type { Translation } from "@/lib/content/schema";
import { cn } from "@/lib/cn";
import { hasSpeech, type SpeechSegment } from "@/lib/speech";
import { SPEECH_LEGEND, SpeechText } from "./speech-text";

export type QuoteView = {
  ref: string;
  translation: Translation;
  text: string;
  /** Words of God and of Jesus, from quoteSegments (server-side). */
  segments?: SpeechSegment[];
};

const CREDIT: Record<Translation, string> = {
  BSB: "Berean Standard Bible",
  KJV: "King James Version",
};

/**
 * Scripture quote, verbatim, with its reference and translation. Set in the scripture
 * face (EB Garamond unless the reader chose "follow my reading face") at the reading size.
 * When an alternate translation is supplied, a small toggle switches between them.
 */
export function QuoteBlock({
  quote,
  alternate,
  className,
}: {
  quote: QuoteView;
  alternate?: QuoteView;
  className?: string;
}) {
  const [showAlt, setShowAlt] = useState(false);
  const q = showAlt && alternate ? alternate : quote;
  return (
    <figure
      className={cn("relative border-b border-rule pt-6 pb-4 pl-6", className)}
    >
      {/* The top rule, broken by an open book: this is the Bible's own text. */}
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 flex -translate-y-1/2 items-center gap-3"
      >
        <span className="h-px flex-1 bg-rule" />
        <BookOpen className="size-5 text-ink-muted" strokeWidth={1.5} />
        <span className="h-px flex-1 bg-rule" />
      </span>
      <blockquote
        lang="en"
        className="read-scripture text-read-0 leading-read text-ink italic"
      >
        <p>
          <SpeechText text={q.text} segments={q.segments} />
        </p>
      </blockquote>
      <figcaption className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-ui text-xs text-ink-muted">
        <cite className="font-semibold tracking-wide text-ink not-italic">
          {q.ref}
        </cite>
        <span title={CREDIT[q.translation]}>{q.translation}</span>
        {alternate && (
          <span
            role="group"
            aria-label="Translation"
            className="ml-auto inline-flex overflow-hidden rounded-full border border-rule"
          >
            {[quote, alternate].map((v, i) => {
              const active = (i === 1) === showAlt;
              return (
                <button
                  key={v.translation}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setShowAlt(i === 1)}
                  className={cn(
                    "px-2 py-0.5 transition-colors",
                    active ? "bg-ink text-on-ink" : "hover:bg-surface-sunken",
                  )}
                >
                  {v.translation}
                </button>
              );
            })}
          </span>
        )}
        {hasSpeech(q.segments) && (
          <span className="basis-full">{SPEECH_LEGEND}</span>
        )}
      </figcaption>
    </figure>
  );
}
