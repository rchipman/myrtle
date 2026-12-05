import { ExternalLink } from "lucide-react";
import type { Source } from "@/lib/content/schema";

const TYPE_LABEL: Record<Source["type"], string> = {
  primary: "Primary source",
  scholarly: "Scholarship",
  museum: "Museum",
  reference: "Reference work",
};

/** The Sources list that ends every page (and fills each "How do we know?" expander). */
export function SourcesList({
  sources,
  heading = "Sources",
}: {
  sources: Source[];
  heading?: string | null;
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
        {sources.map((s) => (
          <li
            key={s.id}
            className="grid grid-cols-[1fr_auto] gap-x-3 border-t border-rule pt-2 first:border-t-0 first:pt-0"
          >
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
