import { BookOpen } from "lucide-react";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import { readingQuote } from "@/lib/content/quote-listen";
import { Disclosure } from "./disclosure";
import { QuoteBlock, QuoteStack } from "./quote-block";

/**
 * "Read the full passage": one expander per reference, loaded on the server.
 * Each passage is the quote block (Rob, 2026-12-17: "we are quoting the bible
 * here, so we should use the quote block"): Listen, the reader's translation
 * with its own switch, the words of God and Jesus in gold, notes, verse
 * numbers and the BSB's headings. References that don't parse, or that the
 * BSB leaves out, are listed as plain text.
 *
 * No two rules stack where scripture sits (Rob, 2026-12-18): laid out open,
 * the passages are one quote stack, the short diamond divider between them;
 * folded, the quote's book divider is the line under the header and the
 * expander's bottom line closes the passage.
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
  const passages = refs.map((ref) => {
    const label = isValidRef(ref) ? formatRef(ref) : ref;
    const quote = isValidRef(ref) ? readingQuote(ref, label) : undefined;
    return { ref, label, quote };
  });
  const plain = passages
    .filter((p) => !p.quote)
    .map((p) => (
      <li key={p.ref} className="font-sans text-sm text-ink-muted">
        {p.ref}
      </li>
    ));
  const quoted = passages.flatMap((p) =>
    p.quote ? [{ ...p, quote: p.quote }] : [],
  );

  if (open)
    return (
      <div className="space-y-4">
        {quoted.length > 0 && (
          <QuoteStack
            quotes={quoted.map((p) => p.quote)}
            className="max-w-(--read-measure)"
          />
        )}
        {plain.length > 0 && <ul className="space-y-2">{plain}</ul>}
      </div>
    );

  return (
    <ul className="space-y-2">
      {quoted.map((p) => (
        <li key={p.ref}>
          <Disclosure
            title={
              <span className="inline-flex items-center gap-2">
                <BookOpen aria-hidden className="size-4 text-ink-muted" />
                Read the full passage
              </span>
            }
            hint={p.label}
            flat={flat}
            ruled
          >
            <QuoteBlock
              quote={p.quote}
              open
              className="max-w-(--read-measure)"
            />
          </Disclosure>
        </li>
      ))}
      {plain}
    </ul>
  );
}
