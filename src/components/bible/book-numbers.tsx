import { ChartTips } from "@/components/myrtle/chart-tips";
import Link from "@/components/myrtle/link";
import { GodMark } from "@/components/myrtle/god-mark";
import { BookEmblem, type CoverBook } from "@/components/progress/journey-row";
import { Portrait } from "@/components/myrtle/portrait";
import { ThemeMedallion } from "@/components/myrtle/theme-medallion";
import { bibleHref } from "@/lib/bible/bible-href";
import { ToneNumbers } from "./tone-numbers";
import {
  BookEchoes,
  GodSpeaksTo,
  PlaceTrail,
  SpeechActs,
} from "./more-numbers";
import { BOOK_BY_OSIS } from "@/lib/bible/books";
import type { BookStats } from "@/lib/bible/stats";
import type { BookTally, Tally } from "@/lib/content/book-tally";
import { PANEL_HEADING } from "@/lib/ui";

export const n = (x: number) => x.toLocaleString("en-US");
const ordinal = (x: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = x % 100;
  return x + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
};
/** How much more often, rounded; very large ratios only mean "rare elsewhere". */
const often = (t: number) => (t >= 20 ? "20× or more" : `${t}×`);
export const pct = (x: number) => `${Math.round(x * 100)}%`;

/** One bar's fill: the book's ink, God's words in their gold. */
export const FILL = "bg-ink-muted/45";
export const GOD_FILL = "bg-(--speech)";

export type Row = {
  label: string;
  value: string;
  count: number;
  face?: Pick<Tally, "portrait" | "god">;
  /** Where the name leads: its glossary entry. */
  href?: string;
  /** A book of the Bible: shown as a small leather cover. */
  book?: CoverBook;
  /** An idea: shown as its theme medallion. */
  theme?: string;
  /** Where in the book, chapter by chapter, in place of the bar: as heights
   * (a word) or as ticks (a refrain). */
  strip?: { counts: number[]; ticks?: boolean; osis: string };
  /** The first verse it comes in, quoted, and where it is. */
  quote?: { text: string; ref: string; href: string };
};
export type List = {
  title: string;
  note?: string;
  rows: Row[];
  faces?: boolean;
  /** Places: each row's portrait as the whole painted medallion. */
  medallions?: boolean;
  /** Fill a full-width section: two columns from sm, reading down. */
  wide?: boolean;
};

/**
 * A book by the numbers (Rob, 2026-12-12: "needs more visuals"): counts from
 * the BSB text (src/lib/bible/stats.ts) and its tagged speech and names
 * (src/lib/content/book-tally.ts). Single-series bars throughout: chapter
 * lengths as columns, each a link to its chapter; every list as a bar per
 * row against its own longest; the top voices as a strip per chapter. The
 * speakers and people wear the faces the reader shows them with, God the
 * hand from the clouds. Counts only, no reading of the book.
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
  const spoken = tally && s.words > 0 ? tally.spokenWords / s.words : 0;
  const facts: Array<{
    label: string;
    value: string;
    note?: string;
    share?: number;
  }> = [
    {
      label: "Words",
      value: n(s.words),
      note:
        s.rank === 1
          ? "The longest book of the 66"
          : `The ${ordinal(s.rank)} longest of the 66 books`,
    },
    {
      label: "Verses",
      value: n(s.verses),
      note: `${s.chapters.length} chapters`,
    },
    {
      label: "Average verse",
      value: `${Math.round(s.avgVerse)} words`,
      note: `The Bible's average is ${Math.round(s.bibleAvgVerse)}`,
    },
  ];
  if (spoken > 0.005)
    facts.push({
      label: "Spoken aloud",
      value: pct(spoken),
      note: "of the words are someone speaking",
      share: spoken,
    });
  if (s.jesusShare)
    facts.push({
      label: "Words of Jesus",
      value: pct(s.jesusShare),
      note: "of the text, as the BSB marks them",
      share: s.jesusShare,
    });

  const tallied = (t: Tally[], unit: (x: number) => string): Row[] =>
    t.map((d) => ({
      label: d.name,
      value: unit(d.count),
      count: d.count,
      face: { portrait: d.portrait, god: d.god },
    }));
  const lists: List[] = [
    ...(tally
      ? [
          {
            title: "Who speaks most",
            note: "Words spoken aloud, as the speech is marked.",
            rows: tallied(tally.speakers, (x) => `${n(x)} words`),
            faces: true,
          },
          {
            title: "People named most",
            note: "Verses that name them.",
            rows: tallied(tally.people, n),
            faces: true,
          },
          {
            title: "Places named most",
            note: "Verses that name them.",
            rows: tallied(tally.places, n),
            medallions: true,
          },
        ]
      : [
          {
            title: "Names it uses most",
            rows: s.names.map((d) => ({
              label: d.name,
              value: n(d.count),
              count: d.count,
            })),
          },
        ]),
    {
      title: "Words it leans on",
      note: "How many times as often as in the rest of the Bible; below, where in the book.",
      rows: s.distinctive.map((d) => ({
        label: d.word,
        value: `${often(d.times)} · ${n(d.count)} times`,
        count: d.count,
        strip: { counts: d.perChapter, osis },
      })),
    },
    {
      title: "Phrases it repeats",
      note: "The same words each time; a mark for each chapter it comes in.",
      rows: s.phrases.map((d) => ({
        label: `“${d.text}”`,
        value: `${n(d.count)}×`,
        count: d.count,
        strip: d.perChapter && { counts: d.perChapter, ticks: true, osis },
        quote: d.first && {
          text: d.first.snippet,
          ref: `${d.first.ch}:${d.first.v}`,
          href: `${bibleHref(osis, d.first.ch)}#bsb-v${d.first.v}`,
        },
      })),
    },
    ...(tally
      ? [
          {
            title: "Ideas it names most",
            note: "Verses that use the word, in any of its forms.",
            rows: tally.concepts.map((d) => ({
              label: d.name,
              value: n(d.count),
              count: d.count,
              href: `/glossary/theme-${d.key}`,
              theme: d.key,
            })),
          },
        ]
      : []),
  ].filter((l) => l.rows.length > 0);

  const voices = tally?.voices.filter((v) => v.chapters.length > 0) ?? [];
  const voiceMax = Math.max(1, ...voices.flatMap((v) => v.chapters));

  return (
    <section
      aria-labelledby="numbers"
      className="mt-(--space-7) scroll-mt-28 border-t border-rule pt-(--space-5)"
    >
      <h2 id="numbers" className={PANEL_HEADING}>
        {title} by the numbers
      </h2>
      <p className="mt-2 max-w-prose font-sans text-sm text-ink-muted">
        Counted from the Berean Standard Bible. These are counts, not readings
        of the book; a word used often isn&rsquo;t always what a book is about.
      </p>

      <dl className="mt-(--space-4) grid grid-cols-1 gap-(--space-4) sm:grid-cols-2 lg:grid-cols-5">
        {facts.map((f) => (
          <div key={f.label}>
            <dt className="type-ui-caption text-ink-muted">{f.label}</dt>
            <dd className="mt-0.5 font-read text-read-2 leading-read-tight tabular-nums">
              {f.value}
            </dd>
            {f.share !== undefined && (
              <dd aria-hidden className="mt-1 h-1.5 rounded-full bg-rule/60">
                <span
                  className={`block h-full rounded-full ${f.label === "Words of Jesus" ? GOD_FILL : FILL}`}
                  style={{ width: `${Math.max(2, f.share * 100)}%` }}
                />
              </dd>
            )}
            {f.note && (
              <dd className="mt-1 type-ui-caption text-ink-muted">{f.note}</dd>
            )}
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
          <ChartTips
            as="ol"
            className="book-bars mt-(--space-3) flex h-28 items-end gap-[2px] border-b border-rule"
          >
            {s.chapters.map((c) => (
              <li key={c.n} className="flex h-full min-w-0 flex-1 items-end">
                <Link
                  href={bibleHref(osis, c.n)}
                  data-tip={`Chapter ${c.n}`}
                  data-tip-note={`${n(c.words)} words`}
                  aria-label={`Chapter ${c.n}, ${n(c.words)} words`}
                  className="block w-full rounded-t-[4px] bg-ink-muted/45 transition-colors hover:bg-ink focus-visible:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  style={{ height: `${Math.max(2, (c.words / max) * 100)}%` }}
                />
              </li>
            ))}
          </ChartTips>
          <div className="mt-1 flex justify-between font-sans text-xs text-ink-muted tabular-nums">
            <span>1</span>
            <span>{s.chapters.length}</span>
          </div>
        </figure>
      )}

      {voices.length > 0 && s.chapters.length > 1 && (
        <figure className="mt-(--space-6)">
          <figcaption className="font-sans text-sm text-ink">
            Where each voice speaks.{" "}
            <span className="text-ink-muted">
              One square per chapter; the darker, the more words.
            </span>
          </figcaption>
          <ChartTips className="mt-(--space-3) space-y-1.5">
            {voices.map((v) => (
              <div key={v.key} className="flex items-center gap-2.5">
                <Face face={v} size={28} />
                <span className="w-28 shrink-0 truncate font-read text-read--1 sm:w-36">
                  {v.name}
                </span>
                <ol className="flex h-6 min-w-0 flex-1 gap-[2px]">
                  {v.chapters.map((w, i) => (
                    <li
                      key={i}
                      data-tip={`${v.name}, chapter ${i + 1}`}
                      data-tip-note={w ? `${n(w)} words` : "Does not speak"}
                      aria-label={`Chapter ${i + 1}, ${n(w)} words`}
                      className="min-w-0 flex-1 rounded-[2px] bg-rule/40"
                    >
                      {w > 0 && (
                        <span
                          className={`block h-full rounded-[2px] ${v.god ? GOD_FILL : "bg-ink"}`}
                          // a floor so one line still shows; square root so
                          // a long speech does not drown every short one
                          style={{
                            opacity: 0.15 + 0.85 * Math.sqrt(w / voiceMax),
                          }}
                        />
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </ChartTips>
        </figure>
      )}

      <div className="mt-(--space-6) grid grid-cols-1 gap-x-(--space-6) gap-y-(--space-7) sm:grid-cols-2 lg:grid-cols-3">
        {lists.map((l) => (
          <BarList key={l.title} list={l} />
        ))}
      </div>

      <HowItNamesGod divine={s.divine} />

      <ToneNumbers
        r={s}
        stripTitle="Each chapter, affirming to negative"
        strip={s.chapterTone.map((c) => ({
          label: String(c.n),
          tone: c,
          href: bibleHref(osis, c.n),
        }))}
        cites={Object.fromEntries(
          (["warm", "hard"] as const).flatMap((k) => {
            const l = k === "warm" ? s.warmest : s.hardest;
            return l
              ? [
                  [
                    k,
                    {
                      ref: `${title} ${l.ref}`,
                      href: bibleHref(osis, Number(l.ref.split(":")[0])),
                    },
                  ],
                ]
              : [];
          }),
        )}
      />

      <SpeechActs
        acts={s.acts}
        verses={s.verses}
        bible={{ acts: s.bibleActs, verses: s.bibleVerses }}
      />

      {tally && (
        <>
          <GodSpeaksTo heard={tally.listeners} />
          <PlaceTrail trail={tally.trail} osis={osis} />
          <BookEchoes
            echoes={tally.echoes}
            osis={osis}
            nt={BOOK_BY_OSIS.get(osis)?.testament === "NT"}
          />
        </>
      )}
    </section>
  );
}

/** A list as bars, each against the list's longest, the count beside it. */
export function BarList({ list: l }: { list: List }) {
  const top = Math.max(1, ...l.rows.map((r) => r.count));
  return (
    <div>
      <h3 className="font-sans text-sm font-semibold text-ink">{l.title}</h3>
      {l.note && <p className="type-ui-caption text-ink-muted">{l.note}</p>}
      <ol
        className={
          l.wide
            ? "mt-3 grid grid-cols-1 gap-x-(--space-6) gap-y-2.5 sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-(--rows)"
            : "mt-3 space-y-2.5"
        }
        style={
          l.wide
            ? ({
                "--rows": `repeat(${Math.ceil(l.rows.length / 2)}, auto)`,
              } as React.CSSProperties)
            : undefined
        }
      >
        {l.rows.map((r) => (
          <li
            key={`${r.label}-${r.value}`}
            className="flex items-center gap-2.5"
          >
            {l.faces && <Face face={r.face} size={32} />}
            {l.medallions &&
              (r.face?.portrait ? (
                <Portrait
                  id={r.face.portrait}
                  size={32}
                  variant="medallion"
                  alt=""
                />
              ) : (
                <Face size={32} />
              ))}
            {r.theme && <ThemeMedallion id={r.theme} size={32} />}
            {r.book && <BookEmblem s={r.book} />}
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                {r.href ? (
                  <Link
                    href={r.href}
                    className="truncate font-read text-read--1 underline decoration-rule underline-offset-4 hover:decoration-ink"
                  >
                    {r.label}
                  </Link>
                ) : (
                  <span className="truncate font-read text-read--1">
                    {r.label}
                  </span>
                )}
                <span className="shrink-0 font-sans text-xs text-ink-muted tabular-nums">
                  {r.value}
                </span>
              </div>
              {r.strip ? (
                <ChapterStrip {...r.strip} />
              ) : (
                <div aria-hidden className="mt-1 h-1.5 rounded-full bg-rule/40">
                  <span
                    className={`block h-full rounded-full ${r.face?.god ? GOD_FILL : FILL}`}
                    style={{ width: `${Math.max(2, (r.count / top) * 100)}%` }}
                  />
                </div>
              )}
              {r.quote && (
                <p className="mt-1 font-read text-read--2 text-ink-muted italic">
                  {r.quote.text}{" "}
                  <Link
                    href={r.quote.href}
                    className="font-sans text-xs not-italic underline decoration-rule underline-offset-2 hover:decoration-ink"
                  >
                    {r.quote.ref}
                  </Link>
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * Where in the book something comes, chapter 1 at the left, on a hairline:
 * a dot in each chapter it comes in, a word's dot growing with its count
 * there, a refrain's all one size (Rob, 2026-12-13: the earlier columns and
 * ticks looked odd). Each chapter is a link.
 */
function ChapterStrip({
  counts,
  ticks,
  osis,
}: {
  counts: number[];
  ticks?: boolean;
  osis: string;
}) {
  const top = Math.max(1, ...counts);
  return (
    <ChartTips className="relative mt-1 flex h-3 items-center">
      <span aria-hidden className="absolute inset-x-0 h-px bg-rule" />
      {counts.map((c, i) => {
        const d = ticks ? 5 : 3 + Math.round(Math.sqrt(c / top) * 4);
        return (
          <Link
            key={i}
            href={bibleHref(osis, i + 1)}
            aria-label={`Chapter ${i + 1}: ${c}`}
            data-tip={`Chapter ${i + 1}`}
            data-tip-note={
              c === 1 ? "Once" : c ? `${c} times` : "Not in this chapter"
            }
            className="relative flex h-full min-w-0 flex-1 items-center justify-center rounded-sm hover:bg-rule/30"
          >
            {c > 0 && (
              <span
                className="block shrink-0 rounded-full bg-ink-muted/70"
                style={{ width: d, height: d }}
              />
            )}
          </Link>
        );
      })}
    </ChartTips>
  );
}

/** Their face as the reader shows it; God the hand; else a quiet blank. */
export function Face({
  face,
  size,
}: {
  face?: Pick<Tally, "portrait" | "god">;
  size: number;
}) {
  if (face?.god) return <GodMark size={size} />;
  if (face?.portrait) return <Portrait id={face.portrait} size={size} alt="" />;
  return (
    <span
      aria-hidden
      className="block shrink-0 rounded-full bg-rule/40"
      style={{ width: size, height: size }}
    />
  );
}

/** The four ways the BSB names God, as bars in God's gold. */
export function HowItNamesGod({ divine: d }: { divine: BookStats["divine"] }) {
  const divine = [
    ["LORD", d.lord, "God's personal name, YHWH, in small capitals"],
    ["God", d.god, ""],
    ["Lord", d.lordTitle, "a title, “master”"],
    ["Lord GOD", d.lordGod, "YHWH with “Lord” before it"],
  ] as const;
  const divineMax = Math.max(1, ...divine.map((x) => x[1]));
  return (
    <div className="mt-(--space-7)">
      <h3 className="font-sans text-sm font-semibold text-ink">
        How it names God
      </h3>
      <dl className="mt-2 grid grid-cols-1 gap-x-(--space-5) gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
        {divine.map(([word, count, note]) => (
          <div key={word}>
            <dt className="flex items-baseline justify-between gap-3">
              <span className="font-read text-read--1">{word}</span>
              <span className="font-sans text-xs text-ink-muted tabular-nums">
                {n(count)}
              </span>
            </dt>
            <dd aria-hidden className="mt-1 h-1.5 rounded-full bg-rule/40">
              {count > 0 && (
                <span
                  className={`block h-full rounded-full ${GOD_FILL}`}
                  style={{
                    width: `${Math.max(2, (count / divineMax) * 100)}%`,
                  }}
                />
              )}
            </dd>
            {note && (
              <dd className="mt-1 type-ui-caption text-ink-muted">{note}</dd>
            )}
          </div>
        ))}
      </dl>
    </div>
  );
}
