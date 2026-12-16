import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import Link from "@/components/myrtle/link";
import { anchorOf, noteAnchor, type Notes } from "@/lib/content/footnotes";
import type { Source } from "@/lib/content/schema";

/** The source-kind badge beside a row. */
const BADGE =
  "self-start rounded-sm border border-rule px-1.5 py-px text-[0.6875rem] text-ink-muted";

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
 *
 * Given `notes` (a key idea's, from `ideaSources`), each row carries the
 * idea's own number for it in the footnote blue and the footnotes' anchor;
 * its title opens the source's entry on Our sources and the outside site
 * is a separate Website link (idea-inline-sources). `extra` adds to a row's
 * links (the card reader's "On page 4"), `brief` leaves out the accessed
 * date and the kind, and past `limit` rows the rest fold away.
 */
export function SourcesList({
  sources,
  heading = "Sources",
  numbered = false,
  notes,
  extra,
  brief = false,
  limit,
}: {
  sources: Source[];
  heading?: string | null;
  numbered?: boolean;
  notes?: Notes;
  extra?: (s: Source) => ReactNode;
  brief?: boolean;
  limit?: number;
}) {
  if (sources.length === 0) return null;
  if (notes) {
    const row = (s: Source) => (
      <NoteRow
        key={s.id}
        source={s}
        notes={notes}
        extra={extra?.(s)}
        brief={brief}
      />
    );
    const shown = limit && sources.length > limit + 1 ? limit : sources.length;
    return (
      <section aria-label={heading ?? "Sources"} className="font-ui text-sm">
        {heading && (
          <h3 className="mb-2 type-ui-heading text-ink">{heading}</h3>
        )}
        <ol className="divide-y divide-rule">
          {sources.slice(0, shown).map(row)}
        </ol>
        {shown < sources.length && (
          <details className="group">
            <summary className="cursor-pointer py-2 type-ui-label text-ink-muted hover:text-ink group-open:hidden">
              Show {sources.length - shown} more sources
            </summary>
            <ol className="divide-y divide-rule border-t border-rule">
              {sources.slice(shown).map(row)}
            </ol>
          </details>
        )}
      </section>
    );
  }
  return (
    <section aria-label={heading ?? "Sources"} className="font-ui text-sm">
      {heading && <h3 className="mb-2 type-ui-heading text-ink">{heading}</h3>}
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
                className="link-underline"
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
                {byline(s)} · accessed {s.accessed}
              </span>
            </span>
            <span className={BADGE}>{TYPE_LABEL[s.type]}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

const byline = (s: Source) =>
  `${s.author}${s.year ? `, ${s.year}` : ""}${
    s.publisher && s.publisher !== s.author ? ` · ${s.publisher}` : ""
  }`;

/** One numbered row of an idea's sources. */
function NoteRow({
  source: s,
  notes,
  extra,
  brief,
}: {
  source: Source;
  notes: Notes;
  extra?: ReactNode;
  brief: boolean;
}) {
  return (
    <li
      id={anchorOf(s.id, notes)}
      className="grid scroll-mt-24 grid-cols-[1.5rem_1fr_auto] gap-x-3 py-3 target:bg-ink/5 data-current:bg-ink/5"
    >
      <span className="text-right font-semibold text-cite tabular-nums">
        {notes[s.id]?.n}
      </span>
      <span className="min-w-0">
        <Link
          href={`/sources#${noteAnchor(s.id)}`}
          className="link-underline text-ink"
        >
          {s.title}
        </Link>
        <span className="mt-0.5 block text-ink-muted">
          {byline(s)}
          {!brief && ` · accessed ${s.accessed}`}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-ink-muted">
          {extra}
          <a
            href={s.url}
            className="inline-flex items-center gap-1 link-underline hover:text-ink"
            rel="noopener noreferrer"
            target="_blank"
          >
            Website
            <ExternalLink aria-hidden className="size-3" />
            <span className="sr-only"> for {s.title} (opens in a new tab)</span>
          </a>
        </span>
      </span>
      {!brief && <span className={BADGE}>{TYPE_LABEL[s.type]}</span>}
    </li>
  );
}
