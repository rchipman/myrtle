"use client";
import Link from "next/link";
import { Check, Flame } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bookmark } from "@/components/myrtle/bookmark";
import { Carousel, SLIDE } from "@/components/myrtle/carousel";
import { Deck } from "@/components/myrtle/deck";
import { Button, ButtonLink } from "@/components/myrtle/button";
import {
  CollectionShelf,
  type ShelfItem,
} from "@/components/myrtle/collection-shelf";
import { Disclosure } from "@/components/myrtle/disclosure";
import { JourneyStation } from "@/components/myrtle/journey-station";
import { PrefsRow } from "@/components/path/first-visit";
import { RuledHeading } from "@/components/myrtle/ornament";
import { QuoteBlock } from "@/components/myrtle/quote-block";
import {
  QuestionCard,
  type QuestionView,
  type QuizView,
} from "@/components/progress/quiz";
import { bibleHref } from "@/lib/bible/bible-href";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import { canonGenre, GENRE_LABEL } from "@/lib/content/read";
import type { Award } from "@/lib/content/schema";
import { addDays, localDay, weekStart, type Day } from "@/lib/progress/dates";
import { CollectibleCard } from "@/components/progress/collectible-card";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { useJourney, type JourneyData } from "@/lib/progress/hooks";
import { journeySummary } from "@/lib/progress/milestones";
import { parseImportFile, type ImportResult } from "@/lib/progress/model";
import {
  awardProgress,
  questionKey,
  reachedKeys,
  XP,
  type BibleBookProgress,
} from "@/lib/progress/rules";
import {
  combineProgress,
  exportProgress,
  getProgress,
  markSeen,
  replaceProgress,
} from "@/lib/progress/store";
import { useReaderName } from "@/lib/prefs";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";

export type ReviewQuestion = {
  quiz: Pick<QuizView, "id" | "book" | "idea">;
  question: QuestionView;
  bookTitle: string;
  where: { title: string; href: string };
};

type Journey = NonNullable<ReturnType<typeof useJourney>>;

const refLabel = (ref: string) => (isValidRef(ref) ? formatRef(ref) : ref);
const quoteView = (q: NonNullable<Award["quote"]>) => ({
  ...q,
  ref: refLabel(q.ref),
});

export function JourneyView({
  data,
  review,
  faces,
  paths,
}: {
  data: JourneyData;
  review: Record<string, ReviewQuestion>;
  faces: CardFaceDisplay[];
  /** Every path to walk, as cards rendered on the server. */
  paths?: ReactNode;
}) {
  const j = useJourney(data);
  const name = useReaderName();
  const ready = j !== null;

  // The sections render after hydration, so a link to "#cards" lands here
  // before its target exists: scroll once they are in.
  useEffect(() => {
    if (!ready || !location.hash) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [ready]);

  return (
    <div className="pb-16">
      <header className="max-w-2xl">
        <h1 className="type-headline-l">
          {name ? `${name}’s journey` : "My Journey"}
        </h1>
        <p className="mt-2 type-lead text-ink-muted">
          From Eden to the ends of the earth, one idea at a time. Your progress
          is kept in this browser.
        </p>
        <PrefsRow />
      </header>

      {data.stations.length === 0 ? (
        <p className="mt-10 font-ui text-ink-muted">The journey opens soon.</p>
      ) : !j ? (
        <p className="mt-10 font-ui text-ink-muted" aria-busy="true">
          Loading your journey…
        </p>
      ) : (
        <div className="mt-10 space-y-14">
          <Where j={j} />
          <Road j={j} data={data} />
          {paths}
          <ReviewNow j={j} review={review} />
          <Cards j={j} faces={faces} />
          <Books j={j} />
          <Streak j={j} />
          <Awards j={j} data={data} />
          <Bookmarks j={j} data={data} faces={faces} />
          <YourData data={data} />
        </div>
      )}
    </div>
  );
}

/* ---------- where you are ---------- */

function Where({ j }: { j: Journey }) {
  const pos = j.station!;
  const s = pos.current;
  const last = j.progress.lastViewed;
  return (
    <section
      aria-labelledby="where"
      className="grid gap-6 lg:grid-cols-[1fr_20rem]"
    >
      <div className={cn(CARD, "flex flex-col gap-6 sm:flex-row")}>
        <div className="flex justify-center sm:block">
          <JourneyStation
            number={s.order}
            place={s.place}
            title={s.traveler}
            portrait={s.portrait}
            locked={false}
            current
            size={112}
          />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="where" className="type-ui-overline text-ink-muted">
            You are here
          </h2>
          <p className="mt-1 type-headline-s">{s.headline}</p>
          <p className="mt-2 font-reading text-lg leading-relaxed">{s.text}</p>
          <QuoteBlock quote={quoteView(s.quote)} className="mt-4" />
        </div>
      </div>

      <div className="space-y-4">
        <div className={CARD}>
          <p className="type-ui-overline text-ink-muted">Experience</p>
          <p className="mt-1 font-reading text-4xl tabular-nums">
            {j.xp.total} <span className="text-xl text-ink-muted">XP</span>
          </p>
          <p className="mt-1 font-ui text-sm">
            Traveler title: <strong>{s.traveler}</strong>
          </p>
          {pos.next ? (
            <div className="mt-4 font-ui">
              <p className="text-sm">
                {j.waiting && pos.toNext === 0 ? (
                  <>
                    You have the XP for <strong>{pos.next.place}</strong>
                  </>
                ) : (
                  <>
                    {pos.toNext} XP to <strong>{pos.next.place}</strong>
                  </>
                )}
              </p>
              <Bar
                percent={pos.along}
                label={`Progress to ${pos.next.place}`}
              />
            </div>
          ) : (
            <p className="mt-4 font-ui text-sm">
              You&apos;ve reached the last station. The road goes on.
            </p>
          )}
          <GateNotice j={j} />
          <Disclosure title="How XP is earned" className="mt-4">
            <XpTable j={j} />
          </Disclosure>
        </div>
        {last && (
          <div className={CARD}>
            <p className="type-ui-overline text-ink-muted">
              Pick up where you left off
            </p>
            <p className="mt-1 font-reading text-lg leading-snug">
              {last.title}
            </p>
            <ButtonLink href={last.href} className="mt-3">
              Continue reading
            </ButtonLink>
          </div>
        )}
      </div>
    </section>
  );
}

function XpTable({ j }: { j: Journey }) {
  const rows: Array<[string, string, number]> = [
    ["Reading a key idea (first time)", `${XP.read}`, j.xp.reads],
    ["Quiz question right first try", `${XP.firstTry}`, j.xp.quizzes],
    ["Review answered right when due", `${XP.review}`, j.xp.reviews],
    ["Each day you read or answer", `${XP.activeDay}`, j.xp.days],
    ["Finishing a book's key ideas", `${XP.bookComplete}`, j.xp.books],
    ["Passing a milestone review", `${XP.milestone}`, j.xp.milestones],
    ["Completing a deep dive", `${XP.deepDive}`, j.xp.dives],
    [
      "Hearing a chapter to the end, or reading it through",
      `${XP.chapter}`,
      j.xp.chapters,
    ],
    [
      "Your first note, first highlight, first save",
      `${XP.firstMark}`,
      j.xp.marks,
    ],
  ];
  return (
    <table className="w-full font-ui text-sm">
      <thead className="sr-only">
        <tr>
          <th>Activity</th>
          <th>XP each</th>
          <th>Your XP</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([what, each, got]) => (
          <tr key={what} className="border-b border-rule last:border-0">
            <td className="py-1.5 pr-2">{what}</td>
            <td className="py-1.5 pr-2 text-ink-muted tabular-nums">+{each}</td>
            <td className="py-1.5 text-right tabular-nums">{got}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Bar({ percent, label }: { percent: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="mt-2 h-1.5 overflow-hidden rounded-full bg-rule"
    >
      <div className="h-full bg-ink" style={{ width: `${percent}%` }} />
    </div>
  );
}

/**
 * A gentle word by the station when a milestone review is waiting. It never
 * blocks anything: reading, quizzes and collecting cards carry on regardless.
 */
function GateNotice({ j }: { j: Journey }) {
  if (!j.waiting && j.pending.length === 0) return null;
  return (
    <div
      role="note"
      aria-labelledby="gate-notice"
      className="mt-4 rounded-md border border-rule-strong bg-surface-sunken p-4 font-ui"
    >
      <p id="gate-notice" className="text-sm leading-relaxed">
        {j.waiting
          ? "Your next stop is ready. A short review of your cards opens the way."
          : "A short review of your cards is ready whenever you are."}
      </p>
      <ButtonLink href="/journey/review" variant="secondary" className="mt-3">
        Review your cards
      </ButtonLink>
    </div>
  );
}

/* ---------- the road ---------- */

function Road({ j, data }: { j: Journey; data: JourneyData }) {
  const at = j.station!.index;
  const shelf: ShelfItem[] = data.stations.map((s, i) => ({
    id: s.id,
    name: s.place,
    portrait: s.portrait,
    collected: i <= at,
  }));
  return (
    <section aria-labelledby="road">
      <RuledHeading id="road">The road</RuledHeading>
      <ol
        className="mt-6 -mx-2 flex gap-2 overflow-x-auto px-2 pt-2 pb-4"
        tabIndex={0}
        aria-label="Stations"
      >
        {data.stations.map((s, i) => (
          <li key={s.id} className="shrink-0">
            <JourneyStation
              number={s.order}
              place={s.place}
              title={`${s.traveler} · ${s.xp} XP`}
              portrait={s.portrait}
              locked={i > at}
              current={i === at}
              size={72}
            />
          </li>
        ))}
      </ol>
      <div className="mt-4">
        <CollectionShelf items={shelf} title="Places visited" />
      </div>
    </section>
  );
}

/* ---------- review ---------- */

function ReviewNow({
  j,
  review,
}: {
  j: Journey;
  review: Record<string, ReviewQuestion>;
}) {
  // The set is fixed when the section mounts, so a question answered right
  // (and so no longer due) stays on screen with its feedback.
  const [keys] = useState(() =>
    j.due
      .map((c) => questionKey(c.quiz, c.q))
      .filter((k) => k in review)
      .slice(0, 10),
  );
  const waiting = j.due.filter(
    (c) => questionKey(c.quiz, c.q) in review,
  ).length;
  return (
    <section aria-labelledby="review">
      <RuledHeading id="review">Review now</RuledHeading>
      {keys.length === 0 ? (
        <p className="mt-6 max-w-2xl font-ui text-ink-muted">
          Nothing to review today. Questions you miss in a quiz come back here
          the next day, then again after longer gaps.
        </p>
      ) : (
        <>
          <p className="mt-6 max-w-2xl font-ui">
            {keys.length === 1
              ? "One question is ready for review."
              : `${keys.length} questions are ready for review.`}{" "}
            {waiting > keys.length && (
              <span className="text-ink-muted">
                {waiting - keys.length} more after these.
              </span>
            )}
          </p>
          <ol className="mt-4 max-w-3xl space-y-4">
            {keys.map((k) => {
              const r = review[k];
              return (
                <li key={k}>
                  <p className="mb-1.5 font-ui text-xs text-ink-muted">
                    {r.bookTitle} ·{" "}
                    <a
                      href={r.where.href}
                      className="underline underline-offset-4"
                    >
                      {r.where.title}
                    </a>
                  </p>
                  <QuestionCard quiz={r.quiz} question={r.question} />
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}

/* ---------- cards ---------- */

function Cards({ j, faces }: { j: Journey; faces: CardFaceDisplay[] }) {
  if (faces.length === 0) return null;
  const standing = new Map(j.cards.map((c) => [c.idea, c]));
  const books: Array<{ id: string; title: string; faces: CardFaceDisplay[] }> =
    [];
  for (const f of faces) {
    const b = books.at(-1);
    if (b && b.id === f.book) b.faces.push(f);
    else books.push({ id: f.book, title: f.bookTitle, faces: [f] });
  }
  const n = j.collectedCount;
  const hasCards = (b: (typeof books)[number]) =>
    b.faces.some((f) => standing.has(f.idea));
  // Books with collected cards come first; the rest fold away so a reader's
  // own cards aren't buried under rows of blank backs.
  const started = books.filter(hasCards);
  const notYet = books.filter((b) => !hasCards(b));
  const shelf = (b: (typeof books)[number]) => (
    <section key={b.id} aria-labelledby={`cards-${b.id}`}>
      <h3 id={`cards-${b.id}`} className="font-reading text-2xl leading-tight">
        {b.title}
      </h3>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {b.faces.map((f) => {
          const c = standing.get(f.idea);
          return (
            <li key={f.idea}>
              <CollectibleCard
                face={f}
                collected={!!c}
                strength={c?.strength}
                practice={c?.practice}
                heading="h4"
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
  return (
    <section aria-labelledby="cards">
      <RuledHeading id="cards">Cards</RuledHeading>
      <p className="mt-6 max-w-2xl font-ui">
        {n === 0
          ? "Answer the questions at the end of a key idea to collect its card."
          : n === 1
            ? "You've collected your first card."
            : `You've collected ${n} cards.`}{" "}
        <span className="text-ink-muted">
          Each review you come through gilds a card&apos;s edge a little more.
        </span>
      </p>
      <div className="mt-6 space-y-10">
        {started.map(shelf)}
        {notYet.length > 0 && (
          <details className="group">
            <summary className="cursor-pointer font-ui text-ink-muted underline underline-offset-4">
              {started.length > 0
                ? `Cards still to find in ${notYet.length} more ${notYet.length === 1 ? "book" : "books"}`
                : `See the cards in all ${notYet.length} books`}
            </summary>
            <div className="mt-6 space-y-10">{notYet.map(shelf)}</div>
          </details>
        )}
      </div>
    </section>
  );
}

/* ---------- books ---------- */

function Books({ j }: { j: Journey }) {
  return (
    <section aria-labelledby="books">
      <RuledHeading id="books">Books</RuledHeading>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {j.books.map((b) => (
          <li key={b.id} className={CARD}>
            <a
              href={`/read/${b.id}`}
              className="font-reading text-xl underline-offset-4 hover:underline"
            >
              {b.title}
            </a>
            {b.complete && (
              <span className="ml-2 inline-flex items-center gap-1 align-middle font-ui text-xs font-semibold">
                <Check aria-hidden className="size-3" strokeWidth={3} />
                Done
              </span>
            )}
            <p className="mt-3 flex justify-between font-ui text-sm">
              <span>Read</span>
              <span className="tabular-nums">{b.percent}%</span>
            </p>
            <Bar percent={b.percent} label={`${b.title}: ideas read`} />
            <p className="mt-1 font-ui text-xs text-ink-muted">
              {b.ideasRead} of {b.ideasTotal} key ideas
            </p>
            <p className="mt-3 flex justify-between font-ui text-sm">
              <span>Quiz mastery</span>
              <span className="tabular-nums">{b.mastery}%</span>
            </p>
            <Bar percent={b.mastery} label={`${b.title}: quiz mastery`} />
            <p className="mt-1 font-ui text-xs text-ink-muted">
              {b.mastered} of {b.questionsTotal} questions right
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- streak ---------- */

const WEEKS = 6;
const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

function Streak({ j }: { j: Journey }) {
  const active = new Set(j.days);
  const first = addDays(weekStart(j.today), -7 * (WEEKS - 1));
  const days: Day[] = Array.from({ length: WEEKS * 7 }, (_, i) =>
    addDays(first, i),
  );
  const shown = days.filter((d) => d <= j.today && active.has(d)).length;
  return (
    <section aria-labelledby="streak">
      <RuledHeading id="streak">Streak</RuledHeading>
      <div className="mt-6 flex flex-wrap items-start gap-8">
        <div className="font-ui">
          <p className="flex items-center gap-2 font-reading text-4xl tabular-nums">
            <Flame aria-hidden className="size-7" />
            {j.streak.current}
            <span className="font-ui text-base text-ink-muted">
              {j.streak.current === 1 ? "day" : "days"} in a row
            </span>
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Longest: {j.streak.longest}{" "}
            {j.streak.longest === 1 ? "day" : "days"}. A day counts when you
            read an idea or answer a question.
          </p>
        </div>
        <div>
          <div
            role="img"
            aria-label={`Active on ${shown} of the last ${WEEKS} weeks' days`}
            className="grid grid-cols-7 gap-1.5"
          >
            {WEEKDAYS.map((w, i) => (
              <span
                key={i}
                aria-hidden
                className="text-center font-ui text-[0.6875rem] text-ink-muted"
              >
                {w}
              </span>
            ))}
            {days.map((d) => {
              const future = d > j.today;
              return (
                <span
                  key={d}
                  aria-hidden
                  title={d}
                  className={cn(
                    "size-6 rounded-sm border",
                    future
                      ? "border-dashed border-rule"
                      : active.has(d)
                        ? "border-ink bg-ink"
                        : "border-rule bg-surface-raised",
                    d === j.today &&
                      "ring-2 ring-ink ring-offset-2 ring-offset-page",
                  )}
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- awards ---------- */

const AWARD_KIND: Record<Award["kind"], string> = {
  habit: "Habit",
  book: "Book",
  "deep-dive": "Deep dive",
  path: "Path",
  bookmark: "Bookmark",
  marks: "Your Bible",
};

const isBookmark = (a: Award) =>
  a.rule.type === "bible-book" || a.rule.type === "bible-arc";

function AwardMeaning({ a }: { a: Award }) {
  return (
    <Disclosure title="What it means" className="mt-4">
      <div className="space-y-2 font-reading leading-relaxed">
        {a.meaning.map((m, i) => (
          <p key={i}>{m}</p>
        ))}
      </div>
      {a.quote && <QuoteBlock quote={quoteView(a.quote)} className="mt-3" />}
    </Disclosure>
  );
}

function AwardOverline({ a, got }: { a: Award; got: boolean }) {
  return (
    <p className="flex items-center gap-2 type-ui-overline text-ink-muted">
      {AWARD_KIND[a.kind]}
      {got && (
        <span className="inline-flex items-center gap-1 text-ink">
          <Check aria-hidden className="size-3" strokeWidth={3} />
          Earned
        </span>
      )}
    </p>
  );
}

/** The rows of the awards shelf, in the order they stand. */
const AWARD_ROWS: Array<{ kind: Award["kind"]; label: string }> = [
  { kind: "path", label: "Paths" },
  { kind: "deep-dive", label: "People" },
  { kind: "habit", label: "Habits" },
  { kind: "marks", label: "Notes, highlights and saves" },
];

/** A progressive badge: where the reader stands in its series. */
type Tier = { level: number; of: number; next?: Award };

/**
 * One badge per series (Rob, 2026-12-07): the highest tier earned, or the
 * first if none is, with the next tier to climb to. Awards outside a series
 * stand alone.
 */
function badges(awards: Award[], earned: Set<string>) {
  const out: Array<{ a: Award; tier?: Tier }> = [];
  const seen = new Set<string>();
  for (const a of awards) {
    if (!a.series) {
      out.push({ a });
      continue;
    }
    if (seen.has(a.series)) continue;
    seen.add(a.series);
    const tiers = awards.filter((x) => x.series === a.series);
    const got = tiers.filter((x) => earned.has(x.id)).length;
    const at = Math.max(got - 1, 0);
    out.push({
      a: tiers[at],
      tier: { level: got, of: tiers.length, next: tiers[got] },
    });
  }
  return out;
}

/**
 * The trophy shelf: one sideways row per kind of award, earned ones first,
 * then the nearest to earning.
 */
function Awards({ j, data }: { j: Journey; data: JourneyData }) {
  const awards = data.awards.filter((a) => !isBookmark(a) && a.kind !== "book");
  if (awards.length === 0) return null;
  const earned = new Set(j.earned.map((a) => a.id));
  const share = (a: Award) => {
    if (earned.has(a.id)) return 2;
    const p = awardProgress(a.rule, j.facts);
    return p.need ? p.have / p.need : 0;
  };
  const rows = AWARD_ROWS.map((r) => ({
    ...r,
    badges: badges(
      awards.filter((a) => a.kind === r.kind),
      earned,
    ).sort((x, y) => share(y.tier?.next ?? y.a) - share(x.tier?.next ?? x.a)),
  })).filter((r) => r.badges.length > 0);
  const isGot = (b: { a: Award; tier?: Tier }) =>
    b.tier ? b.tier.level > 0 : earned.has(b.a.id);
  return (
    <section aria-labelledby="awards">
      <RuledHeading id="awards">Awards</RuledHeading>
      <div className="mt-6 space-y-8">
        {rows.map((r) => (
          <Carousel
            key={r.kind}
            label={r.label}
            tally={`${r.badges.filter(isGot).length} of ${r.badges.length} earned`}
          >
            {r.badges.map((b) => (
              <AwardCard
                key={b.a.series ?? b.a.id}
                a={b.a}
                got={isGot(b)}
                tier={b.tier}
                j={j}
              />
            ))}
          </Carousel>
        ))}
      </div>
    </section>
  );
}

function AwardCard({
  a,
  got,
  tier,
  j,
}: {
  a: Award;
  got: boolean;
  tier?: Tier;
  j: Journey;
}) {
  // a progressive badge counts toward its next tier
  const toward = tier ? tier.next : got ? undefined : a;
  const p = toward ? awardProgress(toward.rule, j.facts) : { have: 0, need: 0 };
  return (
    <li className={cn(CARD, SLIDE, "flex flex-col", !got && "shadow-none")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <AwardOverline a={a} got={got} />
          <h4
            className={cn(
              "mt-1 font-reading text-xl leading-tight",
              !got && "text-ink-muted",
            )}
          >
            {a.title}
          </h4>
        </div>
      </div>
      {tier && (
        <p className="mt-1 font-ui text-xs text-ink-muted tabular-nums">
          {tier.level > 0
            ? `Level ${tier.level} of ${tier.of}`
            : `${tier.of} levels`}
        </p>
      )}
      <p className="mt-1 font-ui text-sm">{(tier?.next ?? a).summary}</p>
      {toward && p.need > 0 && (
        <p className="mt-2 font-ui text-xs text-ink-muted tabular-nums">
          {p.have} of {p.need}
          {tier?.next && tier.level > 0 && ` toward ${tier.next.title}`}
        </p>
      )}
      {tier && !tier.next && (
        <p className="mt-2 font-ui text-xs text-ink-muted">
          Every level earned
        </p>
      )}
      <div className="mt-auto">
        <AwardMeaning a={a} />
      </div>
    </li>
  );
}

/* ---------- bookmarks ---------- */

/** "12 of 50 chapters · reflection to write" */
const stretchSteps = (p: {
  chaptersRead: number;
  chaptersTotal: number;
  reflected: boolean;
}) =>
  `${p.chaptersRead} of ${p.chaptersTotal} ${p.chaptersTotal === 1 ? "chapter" : "chapters"} · ${p.reflected ? "reflection written" : "reflection to write"}`;

type BookShelf = {
  book: BibleBookProgress;
  info: (typeof BOOKS)[number];
  /** The bookmark: every chapter read, then a closing reflection. */
  award?: Award;
  /** The deck: every key idea read (only books with key ideas have one). */
  deck?: Award;
  arcs: Award[];
  /** The deck's back, until each book has its own: see Deck. */
  back?: { src: string; focus: number };
};

/**
 * The books of the Bible, each with one award that grows. Its deck of
 * key-idea cards comes into colour as the book's ideas are read; reading
 * every chapter and writing a closing reflection tucks its bookmark into the
 * deck. Long books also have bookmarks for their arcs along the way. One
 * sideways row per section of the Bible, as on the Read shelf.
 */
function Bookmarks({
  j,
  data,
  faces,
}: {
  j: Journey;
  data: JourneyData;
  faces: CardFaceDisplay[];
}) {
  const marks = data.awards.filter(isBookmark);
  if (marks.length === 0) return null;
  const earned = new Set(j.earned.map((a) => a.id));
  const shelf: BookShelf[] = BOOKS.map((info) => {
    const id = bookSlug(info);
    const of = data.awards.filter(
      (a) => "book" in a.rule && a.rule.book === id,
    );
    const award = of.find((a) => a.rule.type === "bible-book");
    const card = faces.find((f) => f.book === id && f.image)?.image;
    return {
      info,
      book: j.bible.find((b) => b.id === id)!,
      award,
      deck: of.find((a) => a.rule.type === "book-complete"),
      arcs: of.filter((a) => a.rule.type === "bible-arc"),
      back: award?.art ?? (card && { src: card.src, focus: 50 }),
    };
  }).filter((s) => s.award || s.arcs.length > 0);
  const got = (s: BookShelf) => !!s.award && earned.has(s.award.id);
  const done = shelf.filter(got).length;
  const sections = Object.entries(GENRE_LABEL)
    .map(([genre, label]) => ({
      genre,
      label,
      books: shelf.filter((s) => canonGenre(s.info.osis) === genre),
    }))
    .filter((g) => g.books.length > 0);
  return (
    <section aria-labelledby="bookmarks">
      <RuledHeading id="bookmarks">Books of the Bible</RuledHeading>
      <p className="mt-4 max-w-prose font-ui text-sm text-ink-muted">
        Each book has a deck of key-idea cards to collect. Read the whole book
        in the Bible reader and write a short closing reflection, and its
        bookmark joins the deck. Long books have bookmarks for their arcs along
        the way. {done > 0 && `${done} of ${shelf.length} books read.`}
      </p>
      <div className="mt-6 space-y-8">
        {sections.map((g) => (
          <Carousel
            key={g.genre}
            label={g.label}
            tally={`${g.books.filter(got).length} of ${g.books.length} read`}
          >
            {g.books.map((s) => (
              <BookAwardCard key={s.book.id} s={s} j={j} earned={earned} />
            ))}
          </Carousel>
        ))}
      </div>
    </section>
  );
}

function BookAwardCard({
  s,
  j,
  earned,
}: {
  s: BookShelf;
  j: Journey;
  earned: Set<string>;
}) {
  const { award, deck, book, info, arcs } = s;
  const gotMark = !!award && earned.has(award.id);
  const gotDeck = !!deck && earned.has(deck.id);
  // The cards are the book's key ideas (when it has any written yet); the
  // deck award is every one of them read.
  const ideas = j.books.find((b) => b.id === book.id);
  const cards = ideas && ideas.ideasTotal > 0 ? ideas : undefined;
  const gotCards = gotDeck || !!cards?.complete;
  const read = j.facts.chapters.get(book.id);
  const next =
    Array.from({ length: info.chapters }, (_, i) => i + 1).find(
      (c) => !read?.has(c),
    ) ?? 1;
  const begun = book.have > 0 || (cards?.ideasRead ?? 0) > 0;
  const lead = deck ?? award;
  return (
    <li
      className={cn(
        CARD,
        SLIDE,
        "flex flex-col",
        !gotMark && !gotDeck && "shadow-none",
      )}
      aria-label={info.name}
    >
      <div className="flex items-start gap-3">
        <Link
          href={bibleHref(info.osis, next)}
          aria-label={`Read ${info.name} ${next}`}
          className="-ml-1 rounded-sm transition motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <Deck
            name={info.name}
            art={s.back}
            share={
              cards
                ? gotCards
                  ? 1
                  : cards.ideasRead / cards.ideasTotal
                : undefined
            }
            bookmark={{
              fill: book.chaptersRead / book.chaptersTotal,
              earned: gotMark,
              art: award?.art,
            }}
          />
        </Link>
        <div className="min-w-0 pt-2">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 type-ui-overline text-ink-muted">
            {info.name}
          </p>
          <h4
            className={cn(
              "mt-1 font-reading text-xl leading-tight",
              !begun && "text-ink-muted",
            )}
          >
            {lead?.title ?? info.name}
          </h4>
        </div>
      </div>
      <dl className="mt-3 space-y-1 font-ui text-xs tabular-nums">
        <Step
          label="Cards"
          got={gotCards}
          text={
            !cards
              ? "coming soon"
              : gotCards
                ? `all ${cards.ideasTotal} key ideas read`
                : `${cards.ideasRead} of ${cards.ideasTotal} key ideas read`
          }
        />
        <Step
          label="Bookmark"
          got={gotMark}
          text={gotMark ? "the whole book read" : stretchSteps(book)}
        />
      </dl>
      {arcs.length > 0 && (
        <ul aria-label={`Arcs of ${info.name}`} className="mt-4 space-y-2">
          {arcs.map((a) => {
            if (a.rule.type !== "bible-arc") return null;
            const p = awardProgress(a.rule, j.facts);
            const gotArc = earned.has(a.id);
            const { from, to } = a.rule;
            return (
              <li key={a.id} className="flex items-center gap-3">
                <Bookmark
                  size="xs"
                  label=""
                  fill={p.have / p.need}
                  earned={gotArc}
                  art={a.art}
                />
                <Link
                  href={bibleHref(info.osis, from)}
                  className="min-w-0 font-ui text-sm underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                >
                  <span className="font-medium">{a.title}</span>
                  <span className="text-ink-muted tabular-nums">
                    {" "}
                    · {from}–{to}
                    {gotArc && " · earned"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-auto">
        {(deck || award) && (
          <Disclosure title="What it means" className="mt-4">
            <div className="space-y-2 font-reading leading-relaxed">
              {[...(deck?.meaning ?? []), ...(award?.meaning ?? [])].map(
                (m, i) => (
                  <p key={i}>{m}</p>
                ),
              )}
            </div>
            {(deck?.quote ?? award?.quote) && (
              <QuoteBlock
                quote={quoteView((deck?.quote ?? award?.quote)!)}
                className="mt-3"
              />
            )}
          </Disclosure>
        )}
      </div>
    </li>
  );
}

/** One half of a book's award: its cards, or its bookmark. */
function Step({
  label,
  got,
  text,
}: {
  label: string;
  got: boolean;
  text: string;
}) {
  return (
    <div className="flex gap-2">
      <dt className="w-16 shrink-0 font-medium">{label}</dt>
      <dd className={cn("flex items-center gap-1", !got && "text-ink-muted")}>
        {got && <Check aria-hidden className="size-3" strokeWidth={3} />}
        {text}
      </dd>
    </div>
  );
}

/* ---------- export and import ---------- */

type Pending = Extract<ImportResult, { ok: true }>;

function YourData({ data }: { data: JourneyData }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [message, setMessage] = useState<{
    error: boolean;
    text: string;
  } | null>(null);

  function download() {
    const now = Date.now();
    const blob = new Blob([exportProgress(now)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `myrtle-progress-${localDay(now)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage({ error: false, text: "Your progress file is downloading." });
  }

  async function choose(file: File | undefined) {
    if (!file) return;
    setPending(null);
    const r = parseImportFile(await file.text());
    if (input.current) input.current.value = "";
    if (!r.ok) setMessage({ error: true, text: r.error });
    else {
      setMessage(null);
      setPending(r);
    }
  }

  function apply(mode: "combine" | "replace") {
    if (!pending) return;
    if (mode === "combine") combineProgress(pending.state);
    else replaceProgress(pending.state);
    // What the imported file had already reached isn't celebrated again.
    const s = getProgress();
    const today = localDay(Date.now());
    const sum = journeySummary(
      s,
      data.catalog,
      data.stations,
      data.awards,
      today,
    );
    markSeen(reachedKeys(sum, data.stations));
    setPending(null);
    setMessage({
      error: false,
      text:
        mode === "combine"
          ? "Imported. The file's progress was added to this browser's."
          : "Imported. This browser now has the file's progress.",
    });
  }

  const plural = (n: number, one: string, many: string) =>
    `${n} ${n === 1 ? one : many}`;

  return (
    <section aria-labelledby="your-data">
      <RuledHeading id="your-data">Your progress file</RuledHeading>
      <div className="mt-6 max-w-2xl font-ui">
        <p className="text-[0.9375rem] leading-relaxed">
          Your progress lives only in this browser. Download a copy to keep it
          safe or to move it to another device, then import it there.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={download}>Download my progress</Button>
          <Button variant="secondary" onClick={() => input.current?.click()}>
            Import a progress file
          </Button>
          <input
            ref={input}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => void choose(e.target.files?.[0])}
          />
        </div>

        {pending && (
          <div
            role="region"
            aria-label="Confirm import"
            className="mt-5 rounded-xl border border-rule-strong bg-surface-raised p-5"
          >
            <p className="font-semibold">Import this file?</p>
            <p className="mt-1 text-sm">
              It has {plural(pending.counts.reads, "read", "reads")} and{" "}
              {plural(pending.counts.answers, "quiz answer", "quiz answers")}
              {pending.exportedAt &&
                `, saved ${new Date(pending.exportedAt).toLocaleDateString()}`}
              .
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              Combine keeps everything from both. Replace removes this
              browser&apos;s progress first.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button onClick={() => apply("combine")}>Combine</Button>
              <Button variant="secondary" onClick={() => apply("replace")}>
                Replace
              </Button>
              <Button variant="secondary" onClick={() => setPending(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        <p
          role={message?.error ? "alert" : "status"}
          className={cn("mt-4 text-sm", message?.error && "font-semibold")}
        >
          {message?.text}
        </p>
      </div>
    </section>
  );
}
