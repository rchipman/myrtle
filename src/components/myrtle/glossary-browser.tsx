"use client";
/**
 * The glossary's list: a search box, a row of group filters, an A–Z index
 * and the entries under their letters. Searching matches names, other names,
 * the original Hebrew or Greek (and its transliteration) and summaries, ignoring case and accents. An entry linked to directly
 * (/glossary#person-adam) is outlined, and the filters clear so it can show.
 */
import Link from "next/link";
import { ArrowRight, ArrowUp, Search, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Portrait } from "./portrait";
import { OriginalName, SayName } from "./say-name";
import type { GlossaryEntry, GlossaryGroup } from "@/lib/glossary";
import { cn } from "@/lib/cn";

const fold = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const letterOf = (name: string) => {
  const l = fold(name).charAt(0).toUpperCase();
  return /[A-Z]/.test(l) ? l : "#";
};

/** Ideas named under an entry before "and N more". */
const SHOWN = 3;

export function GlossaryBrowser({
  entries,
  groups,
}: {
  entries: GlossaryEntry[];
  groups: readonly GlossaryGroup[];
}) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<GlossaryGroup | null>(null);
  const q = fold(useDeferredValue(query).trim());

  // Arriving at /glossary#key (from a tooltip or sheet): make sure it shows.
  useEffect(() => {
    const show = () => {
      const key = decodeURIComponent(location.hash.slice(1));
      if (!entries.some((e) => e.key === key)) return;
      setQuery("");
      setGroup(null);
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
          (!group || e.group === group) &&
          (!q ||
            fold(e.name).includes(q) ||
            e.aliases.some((a) => fold(a).includes(q)) ||
            (e.original &&
              (fold(e.original.translit).includes(q) ||
                e.original.text.includes(query.trim()))) ||
            fold(e.summary).includes(q)),
      ),
    [entries, group, q, query],
  );

  const letters = useMemo(() => {
    const by = new Map<string, GlossaryEntry[]>();
    for (const e of shown) {
      const l = letterOf(e.name);
      by.set(l, [...(by.get(l) ?? []), e]);
    }
    return by;
  }, [shown]);

  const counts = useMemo(() => {
    const c = new Map<GlossaryGroup, number>();
    for (const e of entries) c.set(e.group, (c.get(e.group) ?? 0) + 1);
    return c;
  }, [entries]);

  return (
    <div>
      <div className="sticky top-0 z-10 -mx-2 bg-page/95 px-2 pt-(--space-3) pb-(--space-3) backdrop-blur-sm">
        <label className="relative block max-w-xl">
          <span className="sr-only">Search the glossary</span>
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people, places, words…"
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

        <div
          role="group"
          aria-label="Show only"
          className="pill-row mt-(--space-3) flex flex-wrap gap-2"
        >
          {groups
            .filter((g) => counts.get(g))
            .map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={group === g}
                onClick={() => setGroup(group === g ? null : g)}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 type-ui-caption transition-colors",
                  group === g
                    ? "border-ink bg-ink text-page"
                    : "border-rule bg-surface-raised text-ink hover:border-ink-muted",
                )}
              >
                {g}
                <span
                  className={group === g ? "text-page/70" : "text-ink-muted"}
                >
                  {counts.get(g)}
                </span>
              </button>
            ))}
        </div>

        <nav aria-label="Jump to a letter" className="mt-(--space-3)">
          <ul className="pill-row flex flex-wrap gap-0.5">
            {[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((l) => (
              <li key={l}>
                {letters.has(l) ? (
                  <a
                    href={`#letter-${l}`}
                    className="inline-flex size-10 items-center justify-center rounded-sm type-ui-label sm:size-7 text-ink hover:bg-surface-sunken"
                  >
                    {l}
                  </a>
                ) : (
                  <span
                    aria-hidden
                    className="inline-flex size-10 items-center justify-center type-ui-label text-rule-strong sm:size-7"
                  >
                    {l}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <p
        aria-live="polite"
        className="mt-(--space-2) type-ui-caption text-ink-muted"
      >
        {shown.length === entries.length
          ? `${entries.length} entries`
          : shown.length === 0
            ? "Nothing matches. Try a shorter word, or clear the filter."
            : `${shown.length} of ${entries.length} entries`}
      </p>

      {[...letters].map(([l, list]) => (
        <section
          key={l}
          id={`letter-${l}`}
          aria-labelledby={`letter-${l}-h`}
          className="mt-(--space-6) scroll-mt-48"
        >
          <h2
            id={`letter-${l}-h`}
            className="border-b border-rule pb-1 font-display text-3xl text-ink"
          >
            {l}
          </h2>
          <ul className="mt-(--space-3) grid grid-cols-1 gap-x-(--space-6) gap-y-(--space-4) md:grid-cols-2">
            {list.map((e) => (
              <li key={e.key}>
                <Entry entry={e} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      <BackToTop />
    </div>
  );
}

/**
 * One entry. When it has a sheet the whole entry is the link to it (Rob,
 * 2026-12-08: "read the full sheet is repeated too much ... clicking the
 * entry jumps to the detail page"): the name's link stretches over the card,
 * an arrow fades in at the right on hover, centred on the medallion (Rob:
 * "so its not everywhere on the page"; always shown where there is no
 * hover), and the card shades on hover. The speaker and the "Read in" and
 * deep-dive links sit above it and keep their own clicks.
 */
function Entry({ entry: e }: { entry: GlossaryEntry }) {
  const rest =
    (e.appearsTotal ?? e.appears.length) - Math.min(SHOWN, e.appears.length);
  const above = "relative z-10";
  return (
    <article
      id={e.key}
      className={`glossary-entry group relative isolate -mx-2 flex scroll-mt-48 items-start gap-(--space-3) rounded-md p-2 ${e.more ? "transition-colors hover:bg-surface-sunken" : ""}`}
    >
      <Portrait
        id={e.portrait ?? ""}
        alt={e.portrait ? "" : e.name}
        kind={e.key.split("-")[0]}
        size={56}
      />
      <div className="min-w-0 flex-1">
        <p className="type-ui-overline pr-6 text-ink-muted">
          {e.label}
          {e.aliases.length > 0 && e.group !== "Measures and money" && (
            <span className="tracking-normal normal-case">
              {" "}
              · also {e.aliases.join(", ")}
            </span>
          )}
        </p>
        <h3 className="font-reading text-[1.1875rem] leading-snug text-ink">
          {e.more ? (
            <Link
              href={e.more}
              className="after:absolute after:inset-0 after:rounded-md focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-1 focus-visible:after:outline-focus"
            >
              {e.name}
              <span className="sr-only">
                {e.more.startsWith("/reference/")
                  ? ": then and now"
                  : ": full sheet"}
              </span>
            </Link>
          ) : (
            e.name
          )}
        </h3>
        {/* no pronunciation: keep its line, so the arrow beside the
            medallion never sits on the summary */}
        {e.say ? (
          <SayName name={e.name} say={e.say} className={above} />
        ) : (
          <span aria-hidden className="block h-4" />
        )}
        <p className="mt-0.5 font-reading text-[0.9375rem] leading-snug text-ink-muted">
          {e.summary}
        </p>
        {e.original && <OriginalName original={e.original} className="mt-1" />}
        {e.appears.length > 0 && (
          <p className="mt-1.5 type-ui-caption text-ink-muted">
            Read in{" "}
            {e.appears.slice(0, SHOWN).map((a, i) => (
              <span key={a.href}>
                {i > 0 && ", "}
                <Link
                  href={a.href}
                  className="relative z-10 text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                >
                  {a.title}
                </Link>
              </span>
            ))}
            {rest > 0 && ` and ${rest} more`}
          </p>
        )}
        {e.dive && (
          <Link
            href={e.dive}
            className="relative z-10 mt-1.5 inline-flex items-center gap-1 type-ui-caption text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
          >
            Take the deep dive
            <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        )}
      </div>
      {e.more && (
        <ArrowRight
          aria-hidden
          className="absolute top-7 right-3 size-4 text-ink-muted opacity-0 transition-[opacity,translate] duration-200 group-focus-within:opacity-100 group-hover:translate-x-0.5 group-hover:text-ink group-hover:opacity-100 [@media(hover:none)]:opacity-100"
        />
      )}
    </article>
  );
}

/**
 * The way out of a long list (Rob, 2026-12-10: "you have to either hit the A
 * or scroll for an hour"): once the reader is a screen and a half down, a
 * round button at the foot of the screen, right, opposite the Continue pill.
 */
function BackToTop() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const on = () => setShown(scrollY > innerHeight * 1.5);
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  return (
    <button
      type="button"
      onClick={() =>
        scrollTo({
          top: 0,
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth",
        })
      }
      tabIndex={shown ? 0 : -1}
      aria-hidden={!shown}
      className={cn(
        "fixed right-(--space-4) bottom-(--space-4) z-40 inline-flex size-11 items-center justify-center rounded-full border border-rule-strong bg-surface-raised text-ink shadow-lift transition-opacity hover:border-ink focus-visible:outline-2 focus-visible:outline-focus print:hidden",
        shown ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      <ArrowUp aria-hidden className="size-5" />
      <span className="sr-only">Back to top</span>
    </button>
  );
}
