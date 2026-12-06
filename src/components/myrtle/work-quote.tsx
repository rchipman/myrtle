import type { WorkQuote } from "@/lib/content/schema";
import { cn } from "@/lib/cn";
import { VerseRule } from "./verse-rule";

/**
 * Words quoted from outside the Bible: a writer, a creed, a hymn or a record.
 * Its rule carries its kind's icon (never the open book, which is
 * Scripture's), the words are set in the reading face rather than the
 * scripture face, and the caption names who, the work and where in it, with
 * the public-domain edition quoted.
 */
export function WorkQuoteBlock({
  quote,
  credit,
  className,
}: {
  quote: Pick<WorkQuote, "kind" | "text" | "who" | "work" | "at">;
  /** The edition or translation quoted: "tr. Philip Schaff (1890)". */
  credit?: string;
  className?: string;
}) {
  return (
    <figure
      className={cn("relative border-b border-rule pt-6 pb-4 pl-6", className)}
    >
      <VerseRule kind={quote.kind} />
      <blockquote
        lang="en"
        className="font-reading text-read-0 leading-read text-ink italic"
      >
        <p>{quote.text}</p>
      </blockquote>
      <figcaption className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-ui text-xs text-ink-muted">
        <cite className="not-italic">
          <span className="font-semibold tracking-wide text-ink">
            {quote.who}
          </span>
          , <span className="italic">{quote.work}</span>
          {quote.at && ` ${quote.at}`}
        </cite>
        {credit && <span>{credit}</span>}
      </figcaption>
    </figure>
  );
}
