import { BookOpen } from "lucide-react";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import { readingQuote } from "@/lib/content/quote-listen";
import { Disclosure } from "./disclosure";
import { QuoteBlock } from "./quote-block";

/**
 * "Read the full passage": one expander per reference, loaded on the server.
 * Each passage is the quote block (Rob, 2026-12-17: "we are quoting the bible
 * here, so we should use the quote block"): Listen, the reader's translation
 * with its own switch, the words of God and Jesus in gold, notes, verse
 * numbers and the BSB's headings. References that don't parse, or that the
 * BSB leaves out, are listed as plain text.
 */
export function PassageReader({
  refs,
  open = false,
  flat = false,
}: {
  refs: string[];
  /** Kept for callers; no longer needed now the switch is site-wide. */
  idPrefix?: string;
  /** Laid out open, each passage under its reference, not folded away
   * (the Path's Go further sheet, Rob 2026-12-13). */
  open?: boolean;
  /** Folded away without a panel of its own, inside a slide. */
  flat?: boolean;
}) {
  return (
    <ul className={open ? "space-y-6" : "space-y-2"}>
      {refs.map((ref) => {
        const label = isValidRef(ref) ? formatRef(ref) : ref;
        const quote = isValidRef(ref) ? readingQuote(ref, label) : undefined;
        if (!quote)
          return (
            <li key={ref} className="font-sans text-sm text-ink-muted">
              {ref}
            </li>
          );
        const text = (
          <QuoteBlock quote={quote} className="max-w-(--read-measure)" />
        );
        if (open) return <li key={ref}>{text}</li>;
        return (
          <li key={ref}>
            <Disclosure
              title={
                <span className="inline-flex items-center gap-2">
                  <BookOpen aria-hidden className="size-4 text-ink-muted" />
                  Read the full passage
                </span>
              }
              hint={label}
              flat={flat}
            >
              {text}
            </Disclosure>
          </li>
        );
      })}
    </ul>
  );
}
