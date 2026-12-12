import Link from "next/link";
import { bibleHref } from "@/lib/bible/bible-href";
import type { BookStats } from "@/lib/bible/stats";
import type { BookTally } from "@/lib/content/book-tally";

const HEADING = "type-ui-heading text-ink";
const n = (x: number) => x.toLocaleString("en-US");
const ordinal = (x: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = x % 100;
  return x + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
};
/** How much more often, rounded; very large ratios only mean "rare elsewhere". */
const often = (t: number) => (t >= 20 ? "20× or more" : `${t}×`);

/**
 * A book by the numbers: counts from the BSB text (src/lib/bible/stats.ts).
 * Single-series bars for chapter lengths, each a link to its chapter with its
 * count in its name; then lists. Counts only, no reading of the book.
 */
export function BookNumbers({
  stats: s,
  title,
  osis,
  tally,
}: {
  stats: BookStats;
  title: string;
  osis: string;
  /** Voices, people and places; replaces the plain "Names it uses most". */
  tally?: BookTally;
}) {
  const max = Math.max(...s.chapters.map((c) => c.words));
  const facts: Array<[string, string, string?]> = [
    [
      "Words",
      n(s.words),
      s.rank === 1
        ? "The longest book of the 66"
        : `The ${ordinal(s.rank)} longest of the 66 books`,
    ],
    ["Verses", n(s.verses), `${s.chapters.length} chapters`],
    [
      "Average verse",
      `${Math.round(s.avgVerse)} words`,
      `The Bible's average is ${Math.round(s.bibleAvgVerse)}`,
    ],
  ];
  if (s.jesusShare)
    facts.push([
      "Words of Jesus",
      `${Math.round(s.jesusShare * 100)}%`,
      "of the text, as the BSB marks them",
    ]);
  const divine = [
    ["LORD", s.divine.lord, "God's personal name, YHWH, in small capitals"],
    ["God", s.divine.god, ""],
    ["Lord", s.divine.lordTitle, "a title, “master”"],
    ["Lord GOD", s.divine.lordGod, "YHWH with “Lord” before it"],
  ] as const;
  const lists = [
    ...(tally
      ? [
          {
            title: "Who speaks most",
            note: "Words spoken aloud, as the speech is marked.",
            rows: tally.speakers.map((d) => ({
              label: d.name,
              value: `${n(d.count)} words`,
            })),
          },
          {
            title: "People named most",
            note: "Verses that name them.",
            rows: tally.people.map((d) => ({
              label: d.name,
              value: n(d.count),
            })),
          },
          {
            title: "Places named most",
            note: "Verses that name them.",
            rows: tally.places.map((d) => ({
              label: d.name,
              value: n(d.count),
            })),
          },
        ]
      : [
          {
            title: "Names it uses most",
            rows: s.names.map((d) => ({ label: d.name, value: n(d.count) })),
          },
        ]),
    {
      title: "Words it leans on",
      note: "Used here far more often than in the rest of the Bible.",
      rows: s.distinctive.map((d) => ({
        label: d.word,
        value: `${n(d.count)} times, ${often(d.times)}`,
      })),
    },
    {
      title: "Phrases it repeats",
      note: "Four words, the same each time.",
      rows: s.phrases.map((d) => ({
        label: `“${d.text}”`,
        value: `${n(d.count)}×`,
      })),
    },
  ].filter((l) => l.rows.length > 0);

  return (
    <section
      aria-labelledby="numbers"
      className="mt-(--space-7) scroll-mt-28 border-t border-rule pt-(--space-5)"
    >
      <h2 id="numbers" className={HEADING}>
        {title} by the numbers
      </h2>
      <p className="mt-2 max-w-prose font-sans text-sm text-ink-muted">
        Counted from the Berean Standard Bible. These are counts, not readings
        of the book; a word used often isn&rsquo;t always what a book is about.
      </p>

      <dl className="mt-(--space-4) grid grid-cols-1 gap-(--space-4) sm:grid-cols-2 lg:grid-cols-4">
        {facts.map(([label, value, note]) => (
          <div key={label}>
            <dt className="type-ui-caption text-ink-muted">{label}</dt>
            <dd className="mt-0.5 font-read text-read-2 leading-read-tight tabular-nums">
              {value}
            </dd>
            {note && <dd className="type-ui-caption text-ink-muted">{note}</dd>}
          </div>
        ))}
      </dl>

      {s.chapters.length > 1 && (
        <figure className="mt-(--space-6)">
          <figcaption className="font-sans text-sm text-ink">
            Chapter lengths, in words.{" "}
            <span className="text-ink-muted">
              Longest is chapter {s.longest.n} ({n(s.longest.words)}); shortest
              is chapter {s.shortest.n} ({n(s.shortest.words)}).
            </span>
          </figcaption>
          <ol className="book-bars mt-(--space-3) flex h-28 items-end gap-[2px] border-b border-rule">
            {s.chapters.map((c) => (
              <li key={c.n} className="flex h-full min-w-0 flex-1 items-end">
                <Link
                  href={bibleHref(osis, c.n)}
                  title={`Chapter ${c.n}: ${n(c.words)} words`}
                  aria-label={`Chapter ${c.n}, ${n(c.words)} words`}
                  className="block w-full rounded-t-[4px] bg-ink-muted/45 transition-colors hover:bg-ink focus-visible:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  style={{ height: `${Math.max(2, (c.words / max) * 100)}%` }}
                />
              </li>
            ))}
          </ol>
          <div className="mt-1 flex justify-between font-sans text-xs text-ink-muted tabular-nums">
            <span>1</span>
            <span>{s.chapters.length}</span>
          </div>
        </figure>
      )}

      <div className="mt-(--space-6) grid grid-cols-1 gap-(--space-6) sm:grid-cols-2 lg:grid-cols-3">
        {lists.map((l) => (
          <div key={l.title}>
            <h3 className="font-sans text-sm font-semibold text-ink">
              {l.title}
            </h3>
            {l.note && (
              <p className="type-ui-caption text-ink-muted">{l.note}</p>
            )}
            <ol className="mt-2 divide-y divide-rule">
              {l.rows.map((r) => (
                <li
                  key={`${r.label}-${r.value}`}
                  className="flex items-baseline justify-between gap-3 py-1.5"
                >
                  <span className="font-read text-read--1">{r.label}</span>
                  <span className="shrink-0 font-sans text-xs text-ink-muted tabular-nums">
                    {r.value}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>

      <div className="mt-(--space-6)">
        <h3 className="font-sans text-sm font-semibold text-ink">
          How it names God
        </h3>
        <dl className="mt-2 grid grid-cols-1 gap-x-(--space-5) gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
          {divine.map(([word, count, note]) => (
            <div key={word}>
              <dt className="font-read text-read--1">
                {word}{" "}
                <span className="font-sans text-xs text-ink-muted tabular-nums">
                  {n(count)}
                </span>
              </dt>
              {note && (
                <dd className="type-ui-caption text-ink-muted">{note}</dd>
              )}
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
