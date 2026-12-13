/**
 * Tone by a word list, questions asked and reading level (Rob, 2026-12-12).
 * Heuristics, shown as heuristics: the note says how each is made, and the
 * verse leaning furthest each way is there so a reader can check the list.
 * Shared by the Read page's whole-Bible numbers and each book's own.
 */
import { ChartTips } from "@/components/myrtle/chart-tips";
import Link from "@/components/myrtle/link";
import type { Reading, Tone3 } from "@/lib/bible/stats-core";
import { n, pct } from "./book-numbers";
import { DraftBadge } from "@/components/myrtle/draft-badge";

/** Blue against orange stays apart for colour-blind readers; always this order. */
const SIDES = [
  { key: "warm", label: "Affirming", fill: "bg-[#4f7f86]" },
  { key: "neutral", label: "Neutral", fill: "bg-ink-muted/25" },
  { key: "hard", label: "Negative", fill: "bg-[#c0705a]" },
] as const;

/** The verse as a quote: its own outer quote marks dropped, long ones cut. */
const clip = (text: string) => {
  // Only a quote that wraps the whole verse; one opened mid-verse stays.
  const t = /^[“‘]/.test(text)
    ? text
        .replace(/^[“‘]+/, "")
        .replace(/[”’]+$/, "")
        .trim()
    : text;
  return t.length > 200 ? `${t.slice(0, 197).trimEnd()}…` : t;
};

const total = (t: Tone3) => Math.max(1, t.warm + t.neutral + t.hard);

/** One stacked bar, affirming first, with a 2px gap between parts. */
function ToneBar({ tone, tall }: { tone: Tone3; tall?: boolean }) {
  const all = total(tone);
  return (
    <span
      aria-hidden
      className={`flex w-full gap-0.5 overflow-hidden rounded-full ${tall ? "h-3" : "h-2.5"}`}
    >
      {SIDES.map((s) =>
        tone[s.key] > 0 ? (
          <span
            key={s.key}
            className={s.fill}
            style={{ width: `${(tone[s.key] / all) * 100}%` }}
          />
        ) : null,
      )}
    </span>
  );
}

const say = (t: Tone3) =>
  SIDES.map((s) => `${s.label} ${pct(t[s.key] / total(t))}`).join(", ");

export type ToneStrip = {
  label: string;
  tone: Tone3;
  href?: string;
};

export function ToneNumbers({
  r,
  strip,
  stripTitle,
  cites,
}: {
  r: Reading;
  /** Each chapter (a book) or each book (the Bible), in order. */
  strip: ToneStrip[];
  stripTitle: string;
  /** Where the warmest and hardest verse are: "Romans 8:28" and its chapter. */
  cites: Partial<Record<"warm" | "hard", { ref: string; href: string }>>;
}) {
  const all = total(r.tone);
  const facts = [
    {
      label: "Questions asked",
      value: n(r.questions),
      note: `${pct(r.questions / all)} of verses ask one`,
    },
    {
      label: "Reading level",
      value: `Grade ${Math.max(1, Math.round(r.grade))}`,
      note: "Flesch–Kincaid, from sentence and word length",
    },
    {
      label: "Vocabulary",
      value: `${n(r.vocabulary)} words`,
      note: "different words used",
    },
  ];
  const leans = [
    { which: "warm" as const, l: r.warmest, title: "Leans warmest" },
    { which: "hard" as const, l: r.hardest, title: "Leans hardest" },
  ].filter((x) => x.l);

  return (
    <div className="mt-(--space-7)">
      <h3 className="font-sans text-sm font-semibold text-ink">
        Tone, by a word list <DraftBadge className="ml-1" />
      </h3>
      <p className="mt-1 max-w-prose type-ui-caption text-ink-muted">
        A rough count, not a reading. Each verse is weighed by a list of warm
        words (love, mercy, joy, save, praise) against hard ones (wrath,
        destroy, death, sin, weep). A &ldquo;not&rdquo; just before a word turns
        it around. Words that cut both ways, like fear and holy, are left out.
      </p>

      <figure className="mt-(--space-4)">
        <ToneBar tone={r.tone} tall />
        <figcaption className="mt-2 flex flex-wrap gap-x-(--space-5) gap-y-1">
          {SIDES.map((s) => (
            <span
              key={s.key}
              className="inline-flex items-center gap-2 font-sans text-sm text-ink"
            >
              <span aria-hidden className={`size-2.5 rounded-full ${s.fill}`} />
              {s.label}
              <span className="tabular-nums text-ink-muted">
                {pct(r.tone[s.key] / all)} · {n(r.tone[s.key])} verses
              </span>
            </span>
          ))}
        </figcaption>
      </figure>

      {strip.length > 1 && (
        <figure className="mt-(--space-5)">
          <figcaption className="type-ui-caption text-ink-muted">
            {stripTitle}
          </figcaption>
          <ChartTips
            as="ol"
            className="mt-2 grid gap-x-1 gap-y-1.5"
            style={{
              gridTemplateColumns: `repeat(auto-fill, minmax(${strip.length > 40 ? "1.75rem" : "2.25rem"}, 1fr))`,
            }}
          >
            {strip.map((x) => {
              const bar = (
                <>
                  <ToneBar tone={x.tone} />
                  <span className="mt-0.5 block text-center font-sans text-[0.625rem] text-ink-muted tabular-nums">
                    {x.label}
                  </span>
                </>
              );
              const title = `${x.label}: ${say(x.tone)}`;
              return (
                <li
                  key={x.label}
                  data-tip={x.label}
                  data-tip-note={say(x.tone)}
                >
                  {x.href ? (
                    <Link
                      href={x.href}
                      aria-label={title}
                      className="block rounded-sm hover:bg-rule/30 focus-visible:outline-2"
                    >
                      {bar}
                    </Link>
                  ) : (
                    <span aria-label={title} className="block">
                      {bar}
                    </span>
                  )}
                </li>
              );
            })}
          </ChartTips>
        </figure>
      )}

      {leans.length > 0 && (
        <dl className="mt-(--space-5) grid grid-cols-1 gap-(--space-4) md:grid-cols-2">
          {leans.map(({ which, l, title }) => {
            const c = cites[which] ?? { ref: l!.ref, href: "#" };
            return (
              <div key={which}>
                <dt className="type-ui-caption text-ink-muted">{title}</dt>
                <dd className="mt-1 font-read text-read--1 text-ink">
                  &ldquo;{clip(l!.text)}&rdquo;{" "}
                  <Link
                    href={c.href}
                    className="font-sans text-sm whitespace-nowrap text-ink-muted underline underline-offset-2 hover:text-ink"
                  >
                    {c.ref}
                  </Link>
                </dd>
              </div>
            );
          })}
        </dl>
      )}

      <dl className="mt-(--space-5) grid grid-cols-1 gap-(--space-4) sm:grid-cols-3">
        {facts.map((f) => (
          <div key={f.label}>
            <dt className="type-ui-caption text-ink-muted">{f.label}</dt>
            <dd className="mt-0.5 font-read text-read-2 leading-read-tight tabular-nums">
              {f.value}
            </dd>
            <dd className="mt-1 type-ui-caption text-ink-muted">{f.note}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
