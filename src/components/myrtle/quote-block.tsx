"use client";

import { useState } from "react";
import type { Translation } from "@/lib/content/schema";
import { cn } from "@/lib/cn";

export type QuoteView = { ref: string; translation: Translation; text: string };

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
      className={cn("relative border-l-2 border-fg py-1 pl-5", className)}
    >
      <blockquote
        lang="en"
        className="read-scripture text-read-0 leading-read text-fg italic"
      >
        <p>{q.text}</p>
      </blockquote>
      <figcaption className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-xs text-fg-muted">
        <cite className="font-semibold tracking-wide text-fg not-italic">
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
                    active
                      ? "bg-fill-strong text-fg-inverse"
                      : "hover:bg-surface-sunken",
                  )}
                >
                  {v.translation}
                </button>
              );
            })}
          </span>
        )}
      </figcaption>
    </figure>
  );
}
