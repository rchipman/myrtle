"use client";
/**
 * The sources index: a search box, a "cited in" filter (a book, Beyond, the
 * glossary…), kind filters, and the sources under their kinds, each with the
 * pages that cite it. Searching matches titles, authors and publishers,
 * ignoring case and accents. A source linked to directly
 * (/sources#source-wikipedia-book-of-ruth) is outlined, and the filters clear
 * so it can show.
 */
import Link from "next/link";
import { ExternalLink, Search, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import type { Source } from "@/lib/content/schema";
import type { SourceEntry } from "@/lib/sources-index";
import { cn } from "@/lib/cn";

const fold = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Pages named under a source before "Show all". */
const SHOWN = 4;

export function SourcesBrowser({
  entries,
  wheres,
  kinds,
}: {
  entries: SourceEntry[];
  wheres: string[];
  kinds: { type: Source["type"]; label: string }[];
}) {
  const [query, setQuery] = useState("");
  const [where, setWhere] = useState("");
  const [kind, setKind] = useState<Source["type"] | null>(null);
  const q = fold(useDeferredValue(query).trim());

  // A book's page links here filtered to it: /sources?in=Genesis#all.
  useEffect(() => {
    const pick = () => {
      const at = new URLSearchParams(location.search).get("in");
      if (at && wheres.includes(at)) setWhere(at);
    };
    pick();
  }, [wheres]);

  useEffect(() => {
    const show = () => {
      const key = decodeURIComponent(location.hash.slice(1));
      if (!entries.some((e) => e.key === key)) return;
      setQuery("");
      setWhere("");
      setKind(null);
      requestAnimationFrame(() =>
        document.getElementById(key)?.scrollIntoView({ block: "center" }),
      );
    };
    show();
    window.addEventListener("hashchange", show);
    return () => window.removeEventListener("hashchange", show);
  }, [entries]);

  const shown = useMemo(
    () =>
      entries.filter(
        (e) =>
          (!kind || e.type === kind) &&
          (!where || e.cited.some((c) => c.where === where)) &&
          (!q ||
            fold(e.title).includes(q) ||
            fold(e.author).includes(q) ||
            (e.publisher && fold(e.publisher).includes(q))),
      ),
    [entries, kind, where, q],
  );

  const counts = useMemo(() => {
    const c = new Map<Source["type"], number>();
    for (const e of entries) c.set(e.type, (c.get(e.type) ?? 0) + 1);
    return c;
  }, [entries]);

  return (
    <div>
      <div className="sticky top-0 z-10 -mx-2 bg-page/95 px-2 pt-(--space-3) pb-(--space-3) backdrop-blur-sm">
        <div className="flex max-w-3xl flex-wrap gap-(--space-3)">
          <label className="relative block min-w-64 flex-1">
            <span className="sr-only">Search the sources</span>
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles, authors, publishers…"
              className="min-h-11 w-full rounded-full border border-rule bg-surface-raised py-2 pr-10 pl-10 type-ui-body text-ink placeholder:text-ink-muted focus-visible:border-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-surface-sunken hover:text-ink"
              >
                <X aria-hidden className="size-4" />
                <span className="sr-only">Clear the search</span>
              </button>
            )}
          </label>
          <label className="flex items-center gap-2 type-ui-caption text-ink-muted">
            Cited in
            <select
              value={where}
              onChange={(e) => setWhere(e.target.value)}
              className="min-h-11 rounded-full border border-rule bg-surface-raised px-3 type-ui-body text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <option value="">Anywhere</option>
              {wheres.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div
          role="group"
          aria-label="Show only"
          className="pill-row mt-(--space-3) flex flex-wrap gap-2"
        >
          {kinds
            .filter((k) => counts.get(k.type))
            .map((k) => (
              <button
                key={k.type}
                type="button"
                aria-pressed={kind === k.type}
                onClick={() => setKind(kind === k.type ? null : k.type)}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 type-ui-caption transition-colors",
                  kind === k.type
                    ? "border-ink bg-ink text-page"
                    : "border-rule bg-surface-raised text-ink hover:border-ink-muted",
                )}
              >
                {k.label}
                <span
                  className={
                    kind === k.type ? "text-page/70" : "text-ink-muted"
                  }
                >
                  {counts.get(k.type)}
                </span>
              </button>
            ))}
        </div>
      </div>

      <p
        aria-live="polite"
        className="mt-(--space-2) type-ui-caption text-ink-muted"
      >
        {shown.length === entries.length
          ? `${entries.length} sources`
          : shown.length === 0
            ? "Nothing matches. Try a shorter word, or clear a filter."
            : `${shown.length} of ${entries.length} sources`}
      </p>

      {kinds.map((k) => {
        const list = shown.filter((e) => e.type === k.type);
        if (list.length === 0) return null;
        return (
          <section
            key={k.type}
            aria-labelledby={`kind-${k.type}`}
            className="mt-(--space-6)"
          >
            <h2
              id={`kind-${k.type}`}
              className="border-b border-rule pb-1 font-display text-3xl text-ink"
            >
              {k.label}
            </h2>
            <ul className="mt-(--space-3) grid grid-cols-1 gap-x-(--space-6) gap-y-(--space-5) md:grid-cols-2">
              {list.map((e) => (
                <li key={e.id}>
                  <Entry entry={e} where={where} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function Entry({ entry: e, where }: { entry: SourceEntry; where: string }) {
  // With a filter on, the pages it names come first.
  const cited = where
    ? [
        ...e.cited.filter((c) => c.where === where),
        ...e.cited.filter((c) => c.where !== where),
      ]
    : e.cited;
  return (
    <article
      id={e.key}
      className="glossary-entry -mx-2 scroll-mt-48 rounded-md p-2"
    >
      <h3 className="font-reading text-[1.1875rem] leading-snug text-ink">
        <a
          href={e.url}
          rel="noopener noreferrer"
          target="_blank"
          className="underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
        >
          {e.title}
          <ExternalLink
            aria-hidden
            className="ml-1 inline size-3.5 align-baseline text-ink-muted"
          />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </h3>
      <p className="mt-0.5 type-ui-caption text-ink-muted">
        {e.author}
        {e.year ? `, ${e.year}` : ""}
        {e.publisher && e.publisher !== e.author ? ` · ${e.publisher}` : ""}
        {e.edition ? ` · ${e.edition}` : ""}
        {e.license ? ` · ${e.license}` : ""} · checked {e.accessed}
      </p>
      {cited.length > 0 ? (
        <Cited cited={cited} where={where} />
      ) : (
        <p className="mt-1.5 type-ui-caption text-ink-muted">
          Used across the site.
        </p>
      )}
    </article>
  );
}

function Cited({
  cited,
  where,
}: {
  cited: SourceEntry["cited"];
  where: string;
}) {
  const line = (list: SourceEntry["cited"]) =>
    list.map((c, i) => (
      <span key={`${c.where}/${c.title}`}>
        {i > 0 && ", "}
        {c.href ? (
          <Link
            href={c.href}
            className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
          >
            {c.title}
          </Link>
        ) : (
          <span className="text-ink">{c.title}</span>
        )}
        {c.where !== where && c.title !== `About ${c.where}` && (
          <span className="text-ink-muted"> ({c.where})</span>
        )}
      </span>
    ));
  const label = `Cited in ${cited.length} ${cited.length === 1 ? "place" : "places"}: `;
  if (cited.length <= SHOWN)
    return (
      <p className="mt-1.5 type-ui-caption text-ink-muted">
        {label}
        {line(cited)}
      </p>
    );
  return (
    <details className="mt-1.5 type-ui-caption text-ink-muted">
      <summary className="cursor-pointer">
        {label}
        {line(cited.slice(0, SHOWN))}
        <span className="text-ink underline underline-offset-4">
          {" "}
          and {cited.length - SHOWN} more
        </span>
      </summary>
      <p className="mt-1">{line(cited.slice(SHOWN))}</p>
    </details>
  );
}
