import { ExternalLink } from "lucide-react";
import { noteAnchor } from "@/lib/content/footnotes";
import type { Source } from "@/lib/content/schema";

const TYPE_LABEL: Record<Source["type"], string> = {
  primary: "Primary source",
  scholarly: "Scholarship",
  museum: "Museum",
  reference: "Reference work",
};

/**
 * The Sources list that ends every page (and fills each "How do we know?"
 * expander). `numbered` shows each row's footnote number and gives it an
 * anchor, for a page whose text cites its sources by number.
 */
export function SourcesList({
  sources,
  heading = "Sources",
  numbered = false,
}: {
  sources: Source[];
  heading?: string | null;
  numbered?: boolean;
}) {
  if (sources.length === 0) return null;
  return (
    <section aria-label={heading ?? "Sources"} className="font-ui text-sm">
      {heading && (
        <h3 className="mb-2 text-xs font-semibold tracking-[0.12em] text-ink-muted uppercase">
          {heading}
        </h3>
      )}
      <ol className="space-y-2">
        {sources.map((s, i) => (
          <li
            key={s.id}
            id={numbered ? noteAnchor(s.id) : undefined}
            className={
              numbered
                ? "grid scroll-mt-24 grid-cols-[1.5rem_1fr_auto] gap-x-3 border-t border-rule pt-2 first:border-t-0 first:pt-0 target:bg-ink/5"
                : "grid grid-cols-[1fr_auto] gap-x-3 border-t border-rule pt-2 first:border-t-0 first:pt-0"
            }
          >
            {numbered && (
              <span className="text-right text-ink-muted tabular-nums">
                {i + 1}.
              </span>
            )}
            <span>
              <a
                href={s.url}
                className="underline decoration-rule-strong underline-offset-2 hover:decoration-ink"
                rel="noopener noreferrer"
                target="_blank"
              >
                {s.title}
                <ExternalLink
                  aria-hidden
                  className="ml-1 inline size-3 align-baseline"
                />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              <span className="block text-ink-muted">
                {s.author}
                {s.year ? `, ${s.year}` : ""}
                {s.publisher ? ` · ${s.publisher}` : ""} · accessed {s.accessed}
              </span>
            </span>
            <span className="self-start rounded-sm border border-rule px-1.5 py-px text-[0.6875rem] text-ink-muted">
              {TYPE_LABEL[s.type]}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
