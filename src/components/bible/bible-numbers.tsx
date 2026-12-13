import { ChartTips } from "@/components/myrtle/chart-tips";
import Link from "@/components/myrtle/link";
import {
  BarList,
  Face,
  FILL,
  GOD_FILL,
  HowItNamesGod,
  n,
  pct,
  type List,
  type Row,
} from "@/components/bible/book-numbers";
import { bibleHref } from "@/lib/bible/bible-href";
import { ToneNumbers } from "@/components/bible/tone-numbers";
import {
  BibleEchoes,
  GodSpeaksTo,
  SpeechActs,
} from "@/components/bible/more-numbers";
import { ACTS } from "@/lib/bible/tone-core";
import type { BibleStats } from "@/lib/bible/stats";
import type { BibleTally, Tally } from "@/lib/content/book-tally";

/**
 * The whole Bible by the numbers (Rob, 2026-12-12: "let's add a by the
 * numbers for the whole bible"): every book's counts added, drawn the way
 * each book's own numbers are. Book lengths as columns, each a link to its
 * book; the top voices as a strip per book; the lists as bars. Counts only.
 */
export function BibleNumbers({
  stats: s,
  tally: t,
}: {
  stats: BibleStats;
  tally: BibleTally;
}) {
  const byOsis = new Map(t.books.map((b) => [b.osis, b]));
  const nameOf = (osis: string) => byOsis.get(osis)?.name ?? osis;
  const ot = 39;
  const facts = [
    { label: "Words", value: n(s.words), note: "in the Berean Standard Bible" },
    {
      label: "Verses",
      value: n(s.verses),
      note: `${n(s.chapters)} chapters`,
    },
    {
      label: "Books",
      value: n(s.books.length),
      note: `${ot} in the Old Testament, ${s.books.length - ot} in the New`,
    },
    {
      label: "Average verse",
      value: `${Math.round(s.avgVerse)} words`,
    },
    {
      label: "Spoken aloud",
      value: pct(t.spokenWords / s.words),
      note: "of the words are someone speaking",
      share: t.spokenWords / s.words,
    },
    {
      label: "Words of Jesus",
      value: pct(s.jesusShare),
      note: "of the text, as the BSB marks them",
      share: s.jesusShare,
      god: true,
    },
  ];

  const max = Math.max(...s.books.map((b) => b.words));
  const voiceMax = Math.max(1, ...t.voices.flatMap((v) => v.books));
  const tallied = (list: Tally[], unit: (x: number) => string): Row[] =>
    list.map((d) => ({
      label: d.name,
      value: unit(d.count),
      count: d.count,
      face: { portrait: d.portrait, god: d.god },
    }));
  const lists: List[] = [
    {
      title: "Who speaks most",
      note: "Words spoken aloud by someone named, as the speech is marked.",
      rows: tallied(t.speakers, (x) => `${n(x)} words`),
      faces: true,
    },
    {
      title: "People named most",
      note: "Verses that name them.",
      rows: tallied(t.people, n),
      faces: true,
    },
    {
      title: "Places named most",
      note: "Verses that name them.",
      rows: tallied(t.places, n),
      medallions: true,
    },
    {
      title: "Ideas it names most",
      note: "Verses that use the word, in any of its forms.",
      rows: t.concepts.map((d) => ({
        label: d.name,
        value: n(d.count),
        count: d.count,
        href: `/glossary/theme-${d.key}`,
        theme: d.key,
      })),
    },
    {
      title: "Phrases it repeats",
      note: "Four words, the same each time.",
      rows: s.phrases.map((d) => ({
        label: `“${d.text}”`,
        value: `${n(d.count)}×`,
        count: d.count,
      })),
    },
  ].filter((l) => l.rows.length > 0);

  return (
    <div>
      <p className="max-w-prose font-sans text-sm text-ink-muted">
        All 66 books, counted from the Berean Standard Bible. These are counts,
        not readings; each book&rsquo;s own page has its numbers too.
      </p>

      <dl className="mt-(--space-4) grid grid-cols-1 gap-(--space-4) sm:grid-cols-3 lg:grid-cols-6">
        {facts.map((f) => (
          <div key={f.label}>
            <dt className="type-ui-caption text-ink-muted">{f.label}</dt>
            <dd className="mt-0.5 font-read text-read-2 leading-read-tight tabular-nums">
              {f.value}
            </dd>
            {f.share !== undefined && (
              <dd aria-hidden className="mt-1 h-1.5 rounded-full bg-rule/60">
                <span
                  className={`block h-full rounded-full ${f.god ? GOD_FILL : FILL}`}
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

      <figure className="mt-(--space-6)">
        <figcaption className="font-sans text-sm text-ink">
          The books by length, in words.{" "}
          <span className="text-ink-muted">
            Longest is {nameOf(s.longest.osis)} ({n(s.longest.words)}); shortest
            is {nameOf(s.shortest.osis)} ({n(s.shortest.words)}).
          </span>
        </figcaption>
        <ChartTips
          as="ol"
          className="mt-(--space-3) flex h-32 items-end gap-[2px] border-b border-rule"
        >
          {s.books.map((b) => {
            const book = byOsis.get(b.osis);
            const style = { height: `${Math.max(2, (b.words / max) * 100)}%` };
            const label = `${nameOf(b.osis)}: ${n(b.words)} words`;
            return (
              <li key={b.osis} className="flex h-full min-w-0 flex-1 items-end">
                {book ? (
                  <Link
                    href={`/read/${book.id}#numbers`}
                    data-tip={nameOf(b.osis)}
                    data-tip-note={`${n(b.words)} words`}
                    aria-label={label}
                    className="block w-full rounded-t-[3px] bg-ink-muted/45 transition-colors hover:bg-ink focus-visible:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    style={style}
                  />
                ) : (
                  <span
                    data-tip={nameOf(b.osis)}
                    data-tip-note={`${n(b.words)} words`}
                    className="block w-full rounded-t-[3px] bg-ink-muted/45"
                    style={style}
                  />
                )}
              </li>
            );
          })}
        </ChartTips>
        <div className="mt-1 flex font-sans text-xs text-ink-muted">
          <span style={{ width: `${(ot / s.books.length) * 100}%` }}>
            Genesis, the Old Testament
          </span>
          <span className="border-l border-rule pl-1.5">Matthew, the New</span>
        </div>
      </figure>

      {t.voices.length > 0 && (
        <figure className="mt-(--space-6)">
          <figcaption className="font-sans text-sm text-ink">
            Where each voice speaks.{" "}
            <span className="text-ink-muted">
              One square per book, Genesis to Revelation; the darker, the more
              words.
            </span>
          </figcaption>
          <ChartTips className="mt-(--space-3) space-y-1.5">
            {t.voices.map((v) => (
              <div key={v.key} className="flex items-center gap-2.5">
                <Face face={v} size={28} />
                <span className="w-20 shrink-0 truncate font-read text-read--1 sm:w-28">
                  {v.name}
                </span>
                <ol className="flex h-6 min-w-0 flex-1 gap-px">
                  {v.books.map((w, i) => {
                    const label = `${v.name}, ${t.books[i]?.name}: ${n(w)} words`;
                    return (
                      <li
                        key={i}
                        data-tip={`${v.name}, ${t.books[i]?.name}`}
                        data-tip-note={w ? `${n(w)} words` : "Does not speak"}
                        aria-label={label}
                        className="min-w-0 flex-1 rounded-[1px] bg-rule/40"
                      >
                        {w > 0 && (
                          <span
                            className={`block h-full rounded-[1px] ${v.god ? GOD_FILL : "bg-ink"}`}
                            style={{
                              opacity: 0.15 + 0.85 * Math.sqrt(w / voiceMax),
                            }}
                          />
                        )}
                      </li>
                    );
                  })}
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
        stripTitle="Each book, affirming to negative"
        strip={s.books.map((b) => ({
          label: b.osis,
          tone: b.tone,
          href: byOsis.get(b.osis)
            ? `/read/${byOsis.get(b.osis)!.id}#numbers`
            : undefined,
        }))}
        cites={Object.fromEntries(
          (["warm", "hard"] as const).flatMap((k) => {
            const l = k === "warm" ? s.warmest : s.hardest;
            const osis = k === "warm" ? s.warmestIn : s.hardestIn;
            return l && osis
              ? [
                  [
                    k,
                    {
                      ref: `${nameOf(osis)} ${l.ref}`,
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
        richest={Object.fromEntries(
          ACTS.map((a) => {
            const b = s.books.reduce((x, y) =>
              y.acts[a] / y.verses > x.acts[a] / x.verses ? y : x,
            );
            return [a, { osis: b.osis, share: b.acts[a] / b.verses }];
          }),
        )}
      />
      <GodSpeaksTo heard={t.listeners} />
      <BibleEchoes echoes={t.echoes} />
    </div>
  );
}
