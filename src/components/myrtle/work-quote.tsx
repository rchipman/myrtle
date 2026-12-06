import type { WorkQuote } from "@/lib/content/schema";
import { cn } from "@/lib/cn";
import { VerseRule } from "./verse-rule";

/**
 * Words quoted from outside the Bible: a person, a writing, a creed, a hymn
 * or a record. Its rule carries its kind's icon (never the open book, which
 * is Scripture's), or the person's medallion when they have a portrait, the words are set in the reading face rather than the
 * scripture face, and the caption names who, the work and where in it, with
 * the public-domain edition quoted.
 */
export function WorkQuoteBlock({
  quote,
  credit,
  portrait,
  className,
}: {
  quote: Pick<WorkQuote, "kind" | "text" | "who" | "work" | "at">;
  /** The edition or translation quoted: "tr. Philip Schaff (1890)". */
  credit?: string;
  /** A person's quote: their portrait, as a medallion on the rule. */
  portrait?: string;
  className?: string;
}) {
  return (
    <figure
      className={cn(
        "relative border-b border-rule pb-4 pl-6",
        portrait && quote.kind === "person" ? "pt-8" : "pt-6",
        className,
      )}
    >
      <VerseRule kind={quote.kind} portrait={portrait} />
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
