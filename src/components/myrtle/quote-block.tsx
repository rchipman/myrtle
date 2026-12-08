"use client";

import { useState } from "react";
import type { Translation } from "@/lib/content/schema";
import { cn } from "@/lib/cn";
import { hasDivine, type SpeechSegment } from "@/lib/speech";
import { SPEECH_LEGEND, SpeechText } from "./speech-text";
import { VerseLink, VerseRule } from "./verse-rule";
import { TranslationSwitch, useTranslation } from "./translation-switch";

export type QuoteView = {
  ref: string;
  translation: Translation;
  text: string;
  /** Words of God and of Jesus, from quoteSegments (server-side). */
  segments?: SpeechSegment[];
  /**
   * The same verses in the other translation (quoteAlternate, server-side),
   * shown instead when the reader has chosen it in the My Journey menu.
   */
  alt?: { translation: Translation; text: string; segments?: SpeechSegment[] };
};

const CREDIT: Record<Translation, string> = {
  BSB: "Berean Standard Bible",
  KJV: "King James Version",
};

/**
 * Scripture quote, verbatim, with its reference and translation. Set in the scripture
 * face (EB Garamond unless the reader chose "follow my reading face") at the reading size.
 * A quote of whole verses carries the other translation too and shows the one the
 * reader chose site-wide (`.tr-pair`; src/lib/translation.ts), with its own small
 * switch to compare the two here (Rob, 2026-12-06); an excerpt stays as cut.
 */
export function QuoteBlock({
  quote,
  alternate,
  className,
}: {
  quote: QuoteView;
  /** Older form of `quote.alt`. */
  alternate?: QuoteView;
  className?: string;
}) {
  const alt = quote.alt ?? alternate;
  return (
    <figure
      className={cn("relative border-b border-rule pt-6 pb-4 pl-6", className)}
    >
      <VerseRule />
      <Passage quote={alt ? { ...quote, alt } : quote} />
    </figure>
  );
}

/**
 * Several passages read one after another (Rob, 2026-12-08: "when multiple
 * verses are stacked we should do something different"): one figure under
 * one open-book rule, each passage with its own reference and switch, parted
 * by a short gilt mark rather than a full rule and a second book.
 */
export function QuoteStack({
  quotes,
  className,
}: {
  quotes: QuoteView[];
  className?: string;
}) {
  if (quotes.length === 1)
    return <QuoteBlock quote={quotes[0]} className={className} />;
  return (
    <figure
      className={cn("relative border-b border-rule pt-6 pb-4 pl-6", className)}
    >
      <VerseRule />
      {quotes.map((q, i) => (
        <div key={q.ref + i}>
          {i > 0 && (
            <span
              aria-hidden
              className="my-(--space-4) flex items-center gap-2 text-gilt"
            >
              <span className="h-px w-6 bg-rule-strong" />
              <span className="size-1.5 rotate-45 rounded-[1px] bg-gilt" />
              <span className="h-px w-6 bg-rule-strong" />
            </span>
          )}
          <Passage quote={q} />
        </div>
      ))}
    </figure>
  );
}

/** One passage: its words, in the chosen translation, and its caption. */
function Passage({ quote }: { quote: QuoteView }) {
  const alt = quote.alt;
  const versions = alt ? [quote, alt] : [quote];
  const global = useTranslation();
  // This quote's own choice, once the reader flips it; until then the site's.
  const [pick, setPick] = useState<Translation | null>(null);
  return (
    <div
      className={cn(alt && "tr-pair")}
      data-pick={alt ? (pick ?? undefined) : undefined}
    >
      {versions.map((v) => (
        <blockquote
          key={v.translation}
          lang="en"
          data-tr={alt ? v.translation : undefined}
          className="read-scripture text-read-0 leading-read text-ink italic"
        >
          <p>
            <SpeechText text={v.text} segments={v.segments} />
          </p>
        </blockquote>
      ))}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-ui text-xs text-ink-muted">
        <cite className="font-semibold tracking-wide text-ink not-italic">
          {quote.ref}
        </cite>
        {/* With a switch, the switch names the translation. */}
        {!alt && (
          <span title={CREDIT[quote.translation]}>{quote.translation}</span>
        )}
        <VerseLink reference={quote.ref} />
        {alt && (
          <TranslationSwitch
            small
            label={`Translation for ${quote.ref}`}
            value={pick ?? global}
            onChange={setPick}
            className="ml-auto"
          />
        )}
        {versions.some((v) => hasDivine(v.segments)) && (
          <span className="basis-full">{SPEECH_LEGEND}</span>
        )}
      </div>
    </div>
  );
}
