"use client";
/**
 * The glossary's list: a search box, a row of group filters and the entries in
 * sections. On the glossary it holds one letter's entries (seo-glossary-split)
 * with a row of links to the other letters; on /reference, every Then & Now
 * term by group. Searching matches names, other names, the original Hebrew or
 * Greek (and its transliteration) and summaries, ignoring case and accents. It
 * covers every letter: the full list is fetched when a reader goes to search.
 * An entry linked to directly (/glossary#person-adam) is outlined and the
 * filters clear so it can show; one filed under another letter is sent there.
 */
import Link from "@/components/myrtle/link";
import { ArrowRight, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  type ReactNode,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Portrait } from "./portrait";
import { OriginalName, SayName } from "./say-name";
import type { GlossaryEntry, GlossaryGroup } from "@/lib/glossary";
import { FilterPill } from "@/components/myrtle/filter-pill";
import { cn } from "@/lib/cn";
import {
  fold,
  glossaryListHref,
  letterHref,
  letterOf,
} from "@/lib/glossary-letters";
import { CloseButton } from "@/components/myrtle/close-button";

/** Ideas named under an entry before "and N more". */
const SHOWN = 3;

const ALPHABET = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

const LETTER =
  "inline-flex size-10 items-center justify-center type-ui-label sm:size-7";

const plural = (n: number) => `${n} ${n === 1 ? "entry" : "entries"}`;

const matches = (e: GlossaryEntry, q: string, raw: string) =>
  fold(e.name).includes(q) ||
  e.aliases.some((a) => fold(a).includes(q)) ||
  (e.original !== undefined &&
    (fold(e.original.translit).includes(q) || e.original.text.includes(raw))) ||
  fold(e.summary).includes(q);

/** The whole glossary, fetched once a visit. */
let whole: Promise<GlossaryEntry[]> | undefined;
const loadWhole = () =>
  (whole ??= fetch("/api/glossary")
    .then((r) => {
      if (!r.ok) throw new Error(`/api/glossary: ${r.status}`);
      return r.json() as Promise<GlossaryEntry[]>;
    })
    .catch((err) => {
      whole = undefined; // the next search tries again
      throw err;
    }));

export type GlossaryBy =
  /** One letter's page, among the letters that have one. */
  | { kind: "letter"; letter: string; letters: string[]; total: number }
  /** Every entry given, in sections by group. */
  | { kind: "group" };

type BrowserProps = {
  entries: GlossaryEntry[];
  groups: readonly GlossaryGroup[];
  by: GlossaryBy;
  /** Closes the list; hidden while searching. */
  foot?: ReactNode;
};

/**
 * Next keeps a visited page's state, so a letter filtered earlier would open
 * filtered from a link. Keyed on the visit, each link opens it whole, while
 * back and forward still return to the search the reader left.
 */
export function GlossaryBrowser(props: BrowserProps) {
  const { bfcacheId } = useRouter();
  return <Browser key={bfcacheId} {...props} />;
}

function Browser({ entries, groups, by, foot }: BrowserProps) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<GlossaryGroup | null>(null);
  const [all, setAll] = useState<GlossaryEntry[] | "failed" | null>(null);
  const letterRow = useRef<HTMLUListElement>(null);
  const raw = useDeferredValue(query).trim();
  const q = fold(raw);
  const letter = by.kind === "letter" ? by.letter : undefined;

  const load = () => {
    if (letter && !Array.isArray(all))
      loadWhole().then(setAll, () => setAll("failed"));
  };

  // Arriving at #key (from a tooltip or sheet): make sure it shows. An old
  // link to an entry or a letter that has moved goes on to its page, as a
  // full load, so the entry is outlined there (:target).
  useEffect(() => {
    let left = false;
    const show = () => {
      const key = location.hash.slice(1); // keys are plain ASCII
      if (!key) return;
      if (entries.some((e) => e.key === key)) {
        setQuery("");
        setGroup(null);
        requestAnimationFrame(() =>
          document.getElementById(key)?.scrollIntoView({ block: "center" }),
        );
        return;
      }
      if (!letter) return;
      const old = /^letter-([A-Z])$/.exec(key)?.[1];
      if (old) {
        if (old !== letter) location.replace(letterHref(old));
        return;
      }
      if (!/^[a-z]+-/.test(key)) return;
      loadWhole().then(
        (list) => {
          const e = list.find((x) => x.key === key);
          if (e && !left) location.replace(glossaryListHref(e.name, e.key));
        },
        () => {}, // the letter's page still stands
      );
    };
    show();
    window.addEventListener("hashchange", show);
    return () => {
      left = true;
      window.removeEventListener("hashchange", show);
    };
  }, [entries, letter]);

  // On a phone the letters scroll sideways: start with this one in view.
  useEffect(() => {
    const row = letterRow.current;
    const here = row?.querySelector<HTMLElement>("[aria-current]");
    if (!row || !here) return;
    const r = row.getBoundingClientRect();
    const h = here.getBoundingClientRect();
    row.scrollLeft += h.left - r.left - (r.width - h.width) / 2;
  }, [letter]);

  // A search reads every letter, so it waits for the full list.
  const everywhere = q !== "" && letter !== undefined;
  const waiting = everywhere && all === null;
  const source = everywhere && Array.isArray(all) ? all : entries;

  const shown = useMemo(
    () =>
      waiting
        ? []
        : source.filter(
            (e) => (!group || e.group === group) && (!q || matches(e, q, raw)),
          ),
    [source, waiting, group, q, raw],
  );

  const sections = useMemo(() => {
    const m = new Map<string, GlossaryEntry[]>();
    if (!letter) for (const g of groups) m.set(g, []);
    for (const e of shown) {
      const s = letter ? letterOf(e.name) : e.group;
      const list = m.get(s);
      if (list) list.push(e);
      else m.set(s, [e]);
    }
    return [...m].filter(([, list]) => list.length > 0);
  }, [shown, letter, groups]);

  const counts = useMemo(() => {
    const c = new Map<GlossaryGroup, number>();
    for (const e of source) c.set(e.group, (c.get(e.group) ?? 0) + 1);
    return c;
  }, [source]);

  const under = letter && !(everywhere && Array.isArray(all));
  const count = waiting
    ? "Searching every letter…"
    : shown.length === 0
      ? "Nothing matches. Try a shorter word, or clear the filter."
      : shown.length < source.length
        ? `${shown.length} of ${plural(source.length)}${under ? ` under ${letter}` : ""}`
        : by.kind === "letter" && under
          ? `${plural(source.length)} under ${letter} · ${by.total} in all`
          : plural(source.length);

  return (
    <div>
      <div className="sticky top-0 z-10 -mx-2 bg-page/95 px-2 pt-(--space-3) pb-(--space-3) backdrop-blur-sm">
        <label className="relative block max-w-xl">
          <span className="sr-only">
            {letter ? "Search the glossary" : "Search Then & Now"}
          </span>
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="search"
            value={query}
            onFocus={load}
            onChange={(e) => {
              load();
              setQuery(e.target.value);
            }}
            placeholder={
              letter
                ? "Search people, places, words…"
                : "Search measures, customs, words…"
            }
            className="min-h-11 w-full rounded-full border border-rule bg-surface-raised py-2 pr-10 pl-10 type-ui-body text-ink placeholder:text-ink-muted focus-visible:border-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <CloseButton
              label="Clear the search"
              onClick={() => setQuery("")}
              className="absolute top-1/2 right-2 -translate-y-1/2"
            />
          )}
        </label>

        <div
          role="group"
          aria-label="Show only"
          className="pill-row mt-(--space-3) flex flex-wrap gap-2"
        >
          {groups
            .filter((g) => counts.get(g) || g === group)
            .map((g) => (
              <FilterPill
                key={g}
                on={group === g}
                count={counts.get(g) ?? 0}
                onClick={() => setGroup(group === g ? null : g)}
              >
                {g}
              </FilterPill>
            ))}
        </div>

        {by.kind === "letter" && (
          <nav aria-label="Glossary by letter" className="mt-(--space-3)">
            <ul ref={letterRow} className="pill-row flex flex-wrap gap-0.5">
              {ALPHABET.map((l) => (
                <li key={l}>
                  {by.letters.includes(l) ? (
                    <Link
                      href={letterHref(l)}
                      aria-current={l === letter && !q ? "page" : undefined}
                      onClick={() => {
                        if (l !== letter) return;
                        setQuery("");
                        setGroup(null);
                      }}
                      className={cn(
                        LETTER,
                        "rounded-sm text-ink hover:bg-surface-sunken",
                        l === letter &&
                          !q &&
                          "font-bold! underline decoration-gilt decoration-2 underline-offset-[0.35em]",
                      )}
                    >
                      {l}
                    </Link>
                  ) : (
                    <span
                      aria-hidden
                      className={cn(LETTER, "text-rule-strong")}
                    >
                      {l}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        )}

        <p
          aria-live="polite"
          className="mt-(--space-2) type-ui-caption text-ink-muted"
        >
          {count}
          {everywhere &&
            all === "failed" &&
            " The other letters didn\u2019t load; type again to retry."}
        </p>
      </div>

      {sections.map(([name, list]) => {
        const id = letter ? `letter-${name}` : fold(name).replaceAll(" ", "-");
        return (
          <section
            key={name}
            id={id}
            aria-labelledby={`${id}-h`}
            className="mt-(--space-6) scroll-mt-48"
          >
            <h2
              id={`${id}-h`}
              className={cn(
                "border-b border-rule pb-1 text-ink",
                letter ? "font-display text-3xl" : "type-headline-m",
              )}
            >
              {name}
              {!letter && (
                <span className="ml-2 type-ui-caption text-ink-muted tabular-nums">
                  {list.length}
                </span>
              )}
            </h2>
            <ul className="mt-(--space-3) grid grid-cols-1 gap-x-(--space-6) gap-y-(--space-4) md:grid-cols-2">
              {list.map((e) => (
                <li key={e.key}>
                  <Entry entry={e} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {foot && !q && (
        <div className="mt-(--space-6) flex flex-wrap items-center justify-between gap-(--space-3) border-t border-rule pt-(--space-4)">
          {foot}
        </div>
      )}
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
      className="glossary-entry gloss-entry"
      data-more={e.more ? "" : undefined}
    >
      <Portrait
        id={e.portrait ?? ""}
        alt={e.portrait ? "" : e.name}
        kind={e.key.split("-")[0]}
        size={56}
      />
      <div className="min-w-0 flex-1">
        <p className="gloss-label">
          {e.label}
          {e.aliases.length > 0 && e.group !== "Measures, money and time" && (
            <span> · also {e.aliases.join(", ")}</span>
          )}
        </p>
        <h3 className="gloss-name text-[1.1875rem]">
          {e.more ? (
            <Link href={e.more}>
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
        {e.say && <SayName name={e.name} say={e.say} className={above} />}
        {/* no pronunciation: the summary sits beside the medallion's arrow,
            so it keeps clear of it */}
        <p className={cn("gloss-summary text-[0.9375rem]", !e.say && "pr-6")}>
          {e.summary}
        </p>
        {e.original && <OriginalName original={e.original} className="mt-1" />}
        {e.appears.length > 0 && (
          <p className="gloss-read">
            Read in{" "}
            {e.appears.slice(0, SHOWN).map((a, i) => (
              <span key={a.href}>
                {i > 0 && ", "}
                <Link href={a.href}>{a.title}</Link>
              </span>
            ))}
            {rest > 0 && ` and ${rest} more`}
          </p>
        )}
        {e.dive && (
          <Link
            href={e.dive}
            className="relative z-10 mt-1.5 inline-flex items-center gap-1 type-ui-caption text-ink link-underline"
          >
            Take the deep dive
            <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        )}
      </div>
      {e.more && <span aria-hidden className="gloss-arrow" />}
    </article>
  );
}
