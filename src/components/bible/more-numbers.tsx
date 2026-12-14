/**
 * Four more heuristics for the numbers (Rob, 2026-12-13): what the verses do
 * (commands to prophecy), who God speaks to, the cross-references between
 * books, and where a book's story moves. Each is a rough count, marked
 * Draft, and the note says how it is made.
 */
import Link from "@/components/myrtle/link";
import { canonGenre } from "@/lib/content/read";
import { getContent } from "@/lib/content/site-content";
import type { EraId } from "@/lib/story";
import { BOOK_BY_OSIS, bookSlug } from "@/lib/bible/books";
import { echoCounts } from "@/lib/bible/xrefs";
import { bibleHref } from "@/lib/bible/bible-href";
import { ACTS, type Act } from "@/lib/bible/tone-core";
import type { Acts } from "@/lib/bible/stats-core";
import type { BibleTally, BookTally, Heard } from "@/lib/content/book-tally";
import { BarList, n, pct, type Row } from "./book-numbers";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import { Portrait } from "@/components/myrtle/portrait";

const ACT_TEXT: Record<Act, { label: string; how: string }> = {
  command: { label: "Commands", how: "“you shall”, “do not”, or a verb first" },
  promise: { label: "Promises", how: "a future “I will”, leaning warm" },
  warning: { label: "Warnings", how: "a future “I will”, leaning hard" },
  blessing: { label: "Blessings", how: "“blessed is”, “may the LORD”" },
  woe: { label: "Woes", how: "“woe”, “cursed is”" },
  prophecy: { label: "Prophecy", how: "“declares the LORD”, “in that day”" },
};

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="font-sans text-sm font-semibold text-ink">
      {children} <DraftBadge className="ml-1" />
    </h3>
  );
}

const Note = ({ children }: { children: React.ReactNode }) => (
  <p className="mt-1 max-w-prose type-ui-caption text-ink-muted">{children}</p>
);

const bookName = (osis: string) => BOOK_BY_OSIS.get(osis)?.name ?? osis;
const bookPage = (osis: string) => {
  const b = BOOK_BY_OSIS.get(osis);
  return b ? `/read/${bookSlug(b)}#numbers` : undefined;
};

/** How often, against the Bible's own rate: "3× the Bible's rate". */
function against(here: number, bible: number) {
  if (bible <= 0 || here <= 0) return undefined;
  const r = here / bible;
  if (r >= 1.5)
    return `${r >= 10 ? Math.round(r) : r.toFixed(1)}× the Bible’s rate`;
  if (r <= 0.67) return `${pct(r)} of the Bible’s rate`;
  return "About the Bible’s rate";
}

export function SpeechActs({
  acts,
  verses,
  bible,
  richest,
}: {
  acts: Acts;
  verses: number;
  /** For a book: the whole Bible's counts, to set it against. */
  bible?: { acts: Acts; verses: number };
  /** For the Bible: the book richest in each act. */
  richest?: Partial<Record<Act, { osis: string; share: number }>>;
}) {
  const top = Math.max(0.01, ...ACTS.map((a) => acts[a] / verses));
  return (
    <div className="mt-(--space-7)">
      <Heading>What the verses do</Heading>
      <Note>
        A verse counts by its wording alone, so a story that reports an order
        counts as a command and a quiet promise without &ldquo;will&rdquo; is
        missed. A verse can do more than one thing.
      </Note>
      <dl className="mt-(--space-4) grid grid-cols-1 gap-x-(--space-6) gap-y-(--space-4) sm:grid-cols-2 lg:grid-cols-3">
        {ACTS.map((a) => {
          const share = acts[a] / Math.max(1, verses);
          const rich = richest?.[a];
          const vs = bible
            ? against(share, bible.acts[a] / Math.max(1, bible.verses))
            : undefined;
          return (
            <div key={a}>
              <dt className="flex items-baseline justify-between gap-3">
                <span className="font-read text-read--1">
                  {ACT_TEXT[a].label}
                </span>
                <span className="font-sans text-xs text-ink-muted tabular-nums">
                  {n(acts[a])} ·{" "}
                  {share > 0 && share < 0.005 ? "<1%" : pct(share)}
                </span>
              </dt>
              <dd aria-hidden className="mt-1 h-1.5 rounded-full bg-rule/40">
                {acts[a] > 0 && (
                  <span
                    className="block h-full rounded-full bg-ink-muted/45"
                    style={{ width: `${Math.max(2, (share / top) * 100)}%` }}
                  />
                )}
              </dd>
              <dd className="mt-1 type-ui-caption text-ink-muted">
                {ACT_TEXT[a].how}
                {vs && <>. {vs}</>}
                {rich && (
                  <>
                    . Most in{" "}
                    {bookPage(rich.osis) ? (
                      <Link
                        href={bookPage(rich.osis)!}
                        className="underline underline-offset-2 hover:text-ink"
                      >
                        {bookName(rich.osis)}
                      </Link>
                    ) : (
                      bookName(rich.osis)
                    )}
                    , {pct(rich.share)}
                  </>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

/** Spoken to someone named, through a prophet, or no listener in the text. */
const HEARD = [
  { key: "named", label: "To someone named", fill: "bg-(--speech)" },
  { key: "prophetic", label: "Through a prophet", fill: "bg-(--speech)/45" },
  { key: "unnamed", label: "No listener named", fill: "bg-ink-muted/25" },
] as const;

export function GodSpeaksTo({ heard: h }: { heard: Heard }) {
  if (h.total < 3) return null;
  const rows: Row[] = h.to.map((t) => ({
    label: t.name,
    value: n(t.count),
    count: t.count,
    face: { portrait: t.portrait },
  }));
  return (
    <div className="mt-(--space-7)">
      <Heading>Who God speaks to</Heading>
      <Note>
        Read from the narration around each of God&rsquo;s words: &ldquo;the
        LORD said to Moses&rdquo;. A &ldquo;him&rdquo; is followed back to the
        last one named. Words a prophet carries (&ldquo;declares the
        LORD&rdquo;) count apart, and many have no listener in the text.
      </Note>
      <figure className="mt-(--space-4)">
        <span
          aria-hidden
          className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full"
        >
          {HEARD.map((s) =>
            h[s.key] > 0 ? (
              <span
                key={s.key}
                className={s.fill}
                style={{ width: `${(h[s.key] / h.total) * 100}%` }}
              />
            ) : null,
          )}
        </span>
        <figcaption className="mt-2 flex flex-wrap gap-x-(--space-5) gap-y-1">
          {HEARD.map((s) => (
            <span
              key={s.key}
              className="inline-flex items-center gap-2 font-sans text-sm text-ink"
            >
              <span aria-hidden className={`size-2.5 rounded-full ${s.fill}`} />
              {s.label}
              <span className="tabular-nums text-ink-muted">
                {pct(h[s.key] / h.total)} · {n(h[s.key])}
              </span>
            </span>
          ))}
        </figcaption>
      </figure>
      {rows.length > 0 && (
        <div className="mt-(--space-5)">
          <BarList
            list={{
              title: "Spoken to most",
              note: "Times God's words are addressed to them.",
              rows,
              faces: true,
              wide: true,
            }}
          />
        </div>
      )}
    </div>
  );
}

const ECHO_NOTE = (
  <>
    Cross-references from OpenBible.info, kept where readers voted them useful.
    They link verses by theme and wording, so most are echoes rather than
    quotations.
  </>
);

/** `href` leads each row somewhere other than the book's own page. */
const bookRows = (
  list: Array<{ osis: string; count: number }>,
  href: (osis: string) => string | undefined = bookPage,
): Row[] =>
  list.map((b) => ({
    label: bookName(b.osis),
    value: n(b.count),
    count: b.count,
    href: href(b.osis),
    book: {
      osis: b.osis,
      name: bookName(b.osis),
      era: getContent().books.find((x) => x.osis === b.osis)?.storyPlace as
        EraId | undefined,
      genre: canonGenre(b.osis),
    },
  }));

export function BookEchoes({
  echoes: e,
  osis,
  nt,
}: {
  echoes: BookTally["echoes"];
  osis: string;
  nt: boolean;
}) {
  if (e.total === 0) return null;
  const same = nt ? e.nt : e.ot;
  const from = BOOK_BY_OSIS.get(osis);
  // each book opens the two books' linked verses side by side (Rob, 2026-12-13)
  const pairPage = (to: string) => {
    const b = BOOK_BY_OSIS.get(to);
    return from && b
      ? `/read/${bookSlug(from)}/echoes/${bookSlug(b)}`
      : undefined;
  };
  const most = e.books[0];
  const mostPage = most && pairPage(most.osis);
  return (
    <div className="mt-(--space-7)">
      <Heading>Echoes in other books</Heading>
      <Note>{ECHO_NOTE}</Note>
      <p className="mt-(--space-3) font-sans text-sm text-ink">
        {n(e.total)} links out:{" "}
        <span className="tabular-nums text-ink-muted">
          {pct(same / e.total)} to the {nt ? "New" : "Old"} Testament,{" "}
          {pct((e.total - same) / e.total)} to the {nt ? "Old" : "New"}
        </span>
      </p>
      {from && most && mostPage && (
        <p className="mt-(--space-2) font-sans text-sm">
          <Link href={mostPage} className="link-underline text-ink">
            See the echoes between {from.name} and {bookName(most.osis)}
          </Link>
          <span className="text-ink-muted">, or any book below</span>
        </p>
      )}
      <div className="mt-(--space-4)">
        <BarList
          list={{
            title: "Linked most",
            rows: bookRows(e.books, pairPage),
            wide: true,
          }}
        />
      </div>
    </div>
  );
}

/**
 * The echoes page for a book and its strongest partner across the testaments
 * (Rob, 2026-12-13: "this component should have a link to the echoes page").
 */
function acrossPair(osis: string) {
  const from = BOOK_BY_OSIS.get(osis);
  if (!from) return undefined;
  let best: string | undefined;
  let most = 0;
  for (const [to, count] of Object.entries(echoCounts(osis))) {
    const b = BOOK_BY_OSIS.get(to);
    if (b && b.testament !== from.testament && count > most) {
      best = to;
      most = count;
    }
  }
  const to = best && BOOK_BY_OSIS.get(best);
  return to
    ? {
        href: `/read/${bookSlug(from)}/echoes/${bookSlug(to)}`,
        names: `${from.name} and ${to.name}`,
      }
    : undefined;
}
const acrossPage = (osis: string) => acrossPair(osis)?.href;

export function BibleEchoes({ echoes: e }: { echoes: BibleTally["echoes"] }) {
  const first = e.otDrawnOn[0];
  const top = first && acrossPair(first.osis);
  return (
    <div className="mt-(--space-7)">
      <Heading>Between the Testaments</Heading>
      <Note>{ECHO_NOTE}</Note>
      <p className="mt-(--space-3) font-sans text-sm text-ink">
        {n(e.total)} links in all;{" "}
        <span className="tabular-nums text-ink-muted">
          {n(e.ntToOt)} from the New Testament back to the Old, {n(e.otToNt)}{" "}
          from the Old forward to the New
        </span>
      </p>
      {top && (
        <p className="mt-(--space-2) font-sans text-sm">
          <Link href={top.href} className="link-underline text-ink">
            See the echoes between {top.names}
          </Link>
          <span className="text-ink-muted">, or any book below</span>
        </p>
      )}
      <div className="mt-(--space-4) grid grid-cols-1 gap-x-(--space-6) gap-y-(--space-7) sm:grid-cols-2">
        <BarList
          list={{
            title: "The Old Testament books the New draws on",
            rows: bookRows(e.otDrawnOn, acrossPage),
          }}
        />
        <BarList
          list={{
            title: "The New Testament books that lean back most",
            rows: bookRows(e.ntLeaning, acrossPage),
          }}
        />
      </div>
    </div>
  );
}

const span = (a: number, b: number) => (a === b ? `${a}` : `${a}–${b}`);

export function PlaceTrail({
  trail,
  osis,
}: {
  trail: BookTally["trail"];
  osis: string;
}) {
  if (trail.length < 2) return null;
  return (
    <div className="mt-(--space-7)">
      <Heading>Where the story moves</Heading>
      <Note>
        The place each chapter names most, in order; a run of chapters naming
        the same place is joined. Named is not always where the story stands:
        Egypt is remembered long after the people leave it.
        {trail.some((t) => t.note && t.at) && (
          <>
            {" "}
            <Link href="#map" className="text-ink link-underline">
              Walk it on the map
            </Link>
            , with why it moves and what happens at each stop.
          </>
        )}
      </Note>
      {/* Each arrow sits in the gap before its place; the list is pulled
          left by one gap and clipped, so the arrow before the first place
          on each line falls outside and no line starts with a hanging
          arrow (Rob, 2026-12-13). */}
      <div className="mt-(--space-4) overflow-hidden py-1">
        <ol className="-ml-7 flex flex-wrap items-center gap-y-2">
          {trail.map((t) => (
            <li
              key={`${t.key}-${t.from}`}
              className="relative inline-flex items-center pl-7"
            >
              <span
                aria-hidden
                className="absolute inset-y-0 left-0 grid w-7 place-items-center text-ink-muted"
              >
                →
              </span>
              <Link
                href={bibleHref(osis, t.from)}
                className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-surface-raised py-0.5 pr-2.5 pl-0.5 font-read text-read--1 text-ink hover:border-ink-muted"
              >
                {t.portrait ? (
                  <Portrait
                    id={t.portrait}
                    size={26}
                    variant="medallion"
                    alt=""
                  />
                ) : (
                  <span className="w-1" />
                )}
                {t.name}{" "}
                <span className="font-sans text-xs text-ink-muted tabular-nums">
                  {span(t.from, t.to)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
