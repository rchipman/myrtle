"use client";
import { ArtSwap, type SwapFields } from "@/components/myrtle/art-swap";
import Image from "next/image";
import Link from "next/link";
import {
  Award as AwardIcon,
  BookOpen,
  Check,
  Download,
  ChevronLeft,
  ChevronRight,
  Flame,
  Footprints,
  NotebookPen,
  Highlighter,
  Layers,
  Map as MapIcon,
  Upload,
  Settings2,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Portrait, PortraitPlaceholder } from "@/components/myrtle/portrait";
import { BookAward } from "@/components/myrtle/book-stamp";
import { TIER_LABEL } from "@/lib/progress/chapters";
import { Carousel, SLIDE } from "@/components/myrtle/carousel";
import { Deck, type DeckArt } from "@/components/myrtle/deck";
import { Button, ButtonLink } from "@/components/myrtle/button";
import {
  CollectionShelf,
  type ShelfItem,
} from "@/components/myrtle/collection-shelf";
import { Disclosure } from "@/components/myrtle/disclosure";
import { JourneyStation } from "@/components/myrtle/journey-station";
import { ReviewPip } from "@/components/shell/journey-menu";
import { PrefsRow } from "@/components/path/first-visit";
import { RuledHeading } from "@/components/myrtle/ornament";
import { Flower } from "@/components/myrtle/brand";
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
import { addDays, localDay, type Day } from "@/lib/progress/dates";
import { CollectibleCard } from "@/components/progress/collectible-card";
import { FixedFace } from "@/components/progress/card-face";
import type { CardFaceDisplay } from "@/lib/card-faces";
import {
  useFetchedJson,
  useJourney,
  useJourneyData,
  type JourneyData,
} from "@/lib/progress/hooks";
import { journeySummary } from "@/lib/progress/milestones";
import {
  liveMarks,
  parseImportFile,
  type ImportResult,
  type MarkRecord,
} from "@/lib/progress/model";
import { AllMarks } from "@/components/progress/all-marks";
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

/** The parts of My Journey that have their own page (Rob, 2026-12-07). */
export type JourneySection =
  "road" | "due" | "cards" | "books" | "marks" | "awards" | "settings";

const SECTION_TITLE: Record<JourneySection, string> = {
  road: "The road",
  due: "Review now",
  cards: "Cards",
  books: "Books of the Bible",
  marks: "Notes and highlights",
  awards: "Awards",
  settings: "Settings",
};

/**
 * My Journey. The hub (no `section`) is short: who you are, a fan of your
 * newest cards with three numbers, then one row per part, each opening its
 * own page (Rob, 2026-12-07, after Deepstash's profile).
 */
export function JourneyView({
  covers = {},
  backs = {},
  section,
  pathCount = 0,
}: {
  /** Each book's painting, by slug (the hub's Books fan). */
  covers?: Record<string, BookCoverArt>;
  /** Each book's deck-back stand-ins, by slug. */
  backs?: Record<string, DeckStandins>;
  section?: JourneySection;
  /** How many paths there are to walk (the hub's Paths row). */
  pathCount?: number;
}) {
  // fetched once per tab (/api/journey/…), each only where it is used
  const data = useJourneyData();
  const review = useFetchedJson<Record<string, ReviewQuestion>>(
    !section || section === "due" ? "/api/journey/review" : null,
  );
  const faces = useFetchedJson<CardFaceDisplay[]>(
    !section || section === "cards" || section === "books"
      ? "/api/journey/faces"
      : null,
  );
  const journey = useJourney(data);
  const extrasIn =
    (review || !(!section || section === "due")) &&
    (faces || !(!section || section === "cards" || section === "books"));
  const j = extrasIn ? journey : null;
  const name = useReaderName();
  const ready = !!j;

  // The sections render after hydration, so a link to "#your-data" lands
  // here before its target exists: scroll once they are in.
  useEffect(() => {
    if (!ready || !location.hash) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [ready]);

  const title = section
    ? SECTION_TITLE[section]
    : name
      ? `${name}’s journey`
      : "My Journey";

  return (
    <div className="pb-16">
      <header className="max-w-2xl">
        {section && (
          <Link
            href="/journey"
            className="mb-3 inline-flex items-center gap-1 font-ui text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
          >
            <ChevronLeft aria-hidden className="size-4" />
            {name ? `${name}’s journey` : "My Journey"}
          </Link>
        )}
        {(section || !j) && <h1 className="type-headline-l">{title}</h1>}
      </header>

      {data?.stations.length === 0 ? (
        <p className="mt-10 font-ui text-ink-muted">The journey opens soon.</p>
      ) : !j ? (
        // a screen tall, so the footer doesn't jump when the journey draws
        // (the audit: CLS 0.77 on /journey)
        <p className="mt-10 min-h-dvh font-ui text-ink-muted" aria-busy="true">
          Loading your journey…
        </p>
      ) : section === "road" ? (
        <div className="mt-8 space-y-14">
          <Where j={j} />
          <Road j={j} data={data!} />
        </div>
      ) : section === "due" ? (
        <div className="mt-8 [&>section:first-child>h2:first-child]:sr-only">
          <ReviewNow j={j} review={review!} />
        </div>
      ) : section === "cards" ? (
        <div className="mt-8 [&>section:first-child>h2:first-child]:sr-only">
          <Cards j={j} faces={faces!} />
        </div>
      ) : section === "books" ? (
        <div className="mt-8 space-y-14 [&>section:first-child>h2:first-child]:sr-only">
          <Bookmarks j={j} data={data!} faces={faces!} backs={backs} />
          <Books j={j} />
        </div>
      ) : section === "marks" ? (
        <div className="mt-8 max-w-3xl">
          <AllMarks progress={j.progress} />
        </div>
      ) : section === "settings" ? (
        <div className="mt-8 max-w-2xl space-y-14">
          <PrefsRow />
          <YourData data={data!} />
        </div>
      ) : section === "awards" ? (
        <div className="mt-8 [&>section:first-child>h2:first-child]:sr-only">
          <Awards j={j} data={data!} />
        </div>
      ) : (
        <Hub
          j={j}
          data={data!}
          faces={faces!}
          covers={covers}
          review={review!}
          title={title}
          pathCount={pathCount}
        />
      )}
    </div>
  );
}

/* ---------- the hub ---------- */

function Hub({
  j,
  data,
  faces,
  covers,
  review,
  title,
  pathCount,
}: {
  j: Journey;
  data: JourneyData;
  faces: CardFaceDisplay[];
  covers: Record<string, BookCoverArt>;
  review: Record<string, ReviewQuestion>;
  title: string;
  pathCount: number;
}) {
  const pos = j.station!;
  const s = pos.current;
  const last = j.progress.lastViewed;
  const byIdea = new Map(faces.map((f) => [f.idea, f]));
  const newest = [...j.cards]
    .filter((c) => byIdea.has(c.idea))
    .sort((a, b) => b.collectedAt - a.collectedAt)
    .map((c) => byIdea.get(c.idea)!);
  // Chapters, not whole books (Rob, 2026-12-07): reading the Bible is a long
  // road, and every chapter on it counts.
  const chaptersRead = j.bible.reduce((n, b) => n + b.chaptersRead, 0);
  const booksRead = j.bible.filter(
    (b) => b.chaptersTotal > 0 && b.chaptersRead === b.chaptersTotal,
  ).length;
  const due = j.due.filter((c) => questionKey(c.quiz, c.q) in review).length;
  const cardsWaiting = j.waiting || j.pending.length > 0;
  const reviewLink =
    cardsWaiting || due > 0
      ? {
          href: cardsWaiting ? "/journey/review" : "/journey/due",
          count: due,
          detail: j.waiting
            ? "Your next stop is ready: a short review opens the way"
            : cardsWaiting
              ? "A short review of your cards is ready"
              : due === 1
                ? "1 question is ready"
                : `${due} questions are ready`,
        }
      : undefined;
  const awards = data.awards.filter((a) => !isBookmark(a) && a.kind !== "book");
  const earned = new Set(j.earned.map((a) => a.id));
  const awardsEarned = awards.filter((a) => earned.has(a.id)).length;
  const ideasDone = j.books.filter((b) => b.complete).length;
  const near = data.stations.slice(
    Math.max(0, pos.index - 2),
    Math.max(0, pos.index - 2) + 5,
  );

  return (
    <>
      <section
        aria-labelledby="who"
        className="-mt-2 flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left"
      >
        <span className="relative flex size-24 shrink-0 rounded-full ring-2 ring-ink ring-offset-4 ring-offset-page">
          {s.portrait ? (
            <Portrait id={s.portrait} size={96} variant="medallion" alt="" />
          ) : (
            <PortraitPlaceholder size={96} kind="place" variant="medallion" />
          )}
          {j.canReview && j.pending.length > 0 && (
            <Link
              href="/journey/review"
              aria-label="A review is ready"
              title="A review is ready"
              className="absolute top-0 right-0 rounded-full transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
            >
              <ReviewPip size="lg" className="ring-3 ring-page" />
            </Link>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h1 id="who" className="type-headline-l">
            {title}
          </h1>
          <p className="mt-1 font-ui text-ink-muted">
            {s.traveler} · Level {s.order} · {j.xp.total} XP
          </p>
          {pos.next && (
            <div className="mx-auto mt-3 max-w-sm font-ui sm:mx-0">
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
          )}
        </div>
        <StreakBadge j={j} />
      </section>

      <section
        aria-label="At a glance"
        className={cn(CARD, "mt-8 overflow-hidden px-2 pt-6 pb-6 sm:px-6")}
      >
        <ul className="grid grid-cols-3 gap-2">
          <Glance
            href="/journey/cards"
            value={j.collectedCount}
            label="Cards collected"
            fan={cardFan(newest, faces)}
          />
          <Glance
            href="/journey/books"
            value={chaptersRead}
            label={chaptersRead === 1 ? "Chapter read" : "Chapters read"}
            fan={bookFan(j, covers)}
          />
          <Glance
            href="/journey/awards"
            value={awardsEarned}
            label={awardsEarned === 1 ? "Award earned" : "Awards earned"}
            fan={awardFan(awards, earned)}
          />
        </ul>
        {newest.length === 0 && (
          <p className="mt-4 px-4 text-center font-ui text-sm text-ink-muted">
            Answer the questions at the end of a key idea to collect its card.
          </p>
        )}
      </section>

      {(last || reviewLink) && (
        <div
          className={cn(
            CARD,
            "mt-6 flex flex-wrap items-center justify-between gap-3",
          )}
        >
          <div className="min-w-0">
            <p className="type-kicker text-ink">
              {last ? "Pick up where you left off" : "Ready for you"}
            </p>
            <p className="mt-1 font-reading text-lg leading-snug">
              {last?.title ?? reviewLink?.detail}
            </p>
          </div>
          {/* One way into review, beside reading (Rob, 2026-12-08: "card
              review and review now should be combined and moved up as a
              secondary button"): the milestone card review while one is
              waiting, else the questions due today. */}
          <div className="flex flex-wrap gap-2">
            {reviewLink && (
              <ButtonLink
                href={reviewLink.href}
                variant={last ? "secondary" : "primary"}
                aria-label={`Review: ${reviewLink.detail}`}
                title={reviewLink.detail}
              >
                Review
                {reviewLink.count > 0 && (
                  <span className="ml-1.5 rounded-full bg-ink px-1.5 text-xs leading-5 font-medium text-on-ink tabular-nums">
                    {reviewLink.count}
                  </span>
                )}
              </ButtonLink>
            )}
            {last && <ButtonLink href={last.href}>Continue reading</ButtonLink>}
          </div>
        </div>
      )}

      <nav aria-label="Your journey" className="mt-6">
        <ul className={cn(CARD, "divide-y divide-rule p-0")}>
          <HubRow
            href="/journey/road"
            sketch="road"
            icon={MapIcon}
            title="The road"
            detail={`${s.place} · station ${s.order} of ${data.stations.length}`}
          >
            {near.map((st) => {
              const i = data.stations.indexOf(st);
              return (
                <Thumb
                  key={st.id}
                  portrait={st.portrait}
                  locked={i > pos.index}
                  current={i === pos.index}
                />
              );
            })}
          </HubRow>
          <HubRow
            href="/journey/cards"
            sketch="cards"
            icon={Layers}
            title="Cards"
            detail={`${j.collectedCount} of ${faces.length} collected`}
          >
            {newest
              .slice(0, 5)
              .map((f) =>
                f.image ? <FaceThumb key={f.idea} src={f.image.src} /> : null,
              )}
          </HubRow>
          <HubRow
            href="/journey/books"
            sketch="books"
            icon={BookOpen}
            title="Books of the Bible"
            detail={`${booksRead} of 66 read · ${ideasDone} ${ideasDone === 1 ? "deck" : "decks"} complete`}
          />
          <HubRow
            href="/journey/marks"
            sketch="notes"
            icon={NotebookPen}
            title="Notes and highlights"
            detail={marksDetail(liveMarks(j.progress))}
          />
          <HubRow
            href="/journey/awards"
            sketch="awards"
            icon={AwardIcon}
            title="Awards"
            detail={`${awardsEarned} of ${awards.length} earned`}
          />
          {pathCount > 0 && (
            <HubRow
              href="/paths"
              sketch="paths"
              icon={Footprints}
              title="Paths"
              detail={`${pathCount} guided ${pathCount === 1 ? "path" : "paths"}, a few minutes a step`}
            />
          )}
        </ul>
      </nav>

      <ul className={cn(CARD, "mt-6 p-0")}>
        <HubRow
          href="/journey/settings"
          sketch="settings"
          icon={Settings2}
          title="Settings"
          detail="How you read, and your progress file"
        />
      </ul>
    </>
  );
}

/** A book's painting, for the hub's Books fan. */
/** What stands in for a book's deck back (see Deck). */
export type DeckStandins = Pick<DeckArt, "sketch" | "cc">;

export type BookCoverArt = {
  src: string;
  alt?: string;
  focus?: [number, number];
  /** An artwork with nudity, and the picture shown when the reader hides it. */
  nudity?: true;
  swap?: SwapFields;
};

/** One card in an at-a-glance fan: earned ones in colour, the rest muted. */
/** `card`: a whole key-idea card (5:7, its own frame), not a 4:5 picture. */
type FanItem = { key: string; got: boolean; face: ReactNode; card?: boolean };

const FAN_IMG = (got: boolean) =>
  cn("object-cover", !got && "opacity-45 grayscale");

/**
 * Collected cards first, newest on top, then cards still to collect: the
 * real cards in miniature (Rob, 2026-12-11), the uncollected grey and faded
 * as on the Cards page.
 */
function cardFan(earned: CardFaceDisplay[], all: CardFaceDisplay[]) {
  const got = new Set(earned.map((f) => f.idea));
  return [...earned, ...all.filter((f) => !got.has(f.idea))]
    .slice(0, 3)
    .map<FanItem>((f) => ({
      key: f.idea,
      got: got.has(f.idea),
      card: true,
      face: (
        <div
          inert
          className={cn(
            "[&_.animate-bounce]:hidden",
            !got.has(f.idea) && "opacity-45 grayscale",
          )}
        >
          <FixedFace
            face={f}
            width={112}
            scene={false}
            className="rounded-lg border-0 shadow-none"
          />
        </div>
      ),
    }));
}

/** Books read first, then books under way (both in colour), then the rest. */
function bookFan(j: Journey, covers: Record<string, BookCoverArt>) {
  const rank = (b: Journey["bible"][number]) =>
    b.chaptersTotal > 0 && b.chaptersRead === b.chaptersTotal
      ? 0
      : b.chaptersRead > 0
        ? 1
        : 2;
  return j.bible
    .filter((b) => covers[b.id])
    .map((b, i) => ({ b, i, r: rank(b) }))
    .sort((x, y) => x.r - y.r || x.i - y.i)
    .slice(0, 3)
    .map<FanItem>(({ b, r }) => {
      const c = covers[b.id];
      return {
        key: b.id,
        got: r < 2,
        face: (
          <>
            <ArtSwap img={{ alt: "", ...c }}>
              {(pic, paired) => {
                const [fx, fy] = pic.focus ?? [0.5, 0.5];
                return (
                  <Image
                    src={pic.src}
                    alt=""
                    fill
                    sizes="112px"
                    loading={paired ? "lazy" : undefined}
                    style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
                    className={FAN_IMG(r < 2)}
                  />
                );
              }}
            </ArtSwap>
            {/* the book's cover plate, in miniature (Rob, 2026-12-07) */}
            <span className="absolute inset-x-2 bottom-2.5 rounded-sm border border-rule-strong bg-surface-raised/92 px-1 pt-1.5 pb-1.5 text-center shadow-[0_0.25rem_0.75rem_rgb(0_0_0/0.25)] outline outline-offset-2 outline-surface-raised/80">
              <span className="flex items-center justify-center gap-1">
                <span className="h-px w-3 bg-gilt" />
                <svg viewBox="-26 -26 52 52" className="size-3">
                  <Flower />
                </svg>
                <span className="h-px w-3 bg-gilt" />
              </span>
              <span className="mt-0.5 block truncate font-reading text-sm leading-tight text-ink">
                {b.name}
              </span>
            </span>
          </>
        ),
      };
    });
}

const AWARD_ICON: Partial<Record<Award["kind"], LucideIcon>> = {
  path: Footprints,
  "deep-dive": BookOpen,
  habit: Flame,
  marks: Highlighter,
};

/** Awards earned first, then ones still to earn: a medal-like tile each. */
function awardFan(awards: Award[], earned: Set<string>) {
  return [
    ...awards.filter((a) => earned.has(a.id)),
    ...awards.filter((a) => !earned.has(a.id)),
  ]
    .slice(0, 3)
    .map<FanItem>((a) => {
      const got = earned.has(a.id);
      const Icon = AWARD_ICON[a.kind] ?? AwardIcon;
      return {
        key: a.id,
        got,
        face: (
          <span
            className={cn(
              "absolute inset-0 flex flex-col items-center justify-center gap-2 px-2 text-center",
              !got && "opacity-55",
            )}
          >
            <span
              className={cn(
                "grid size-11 place-items-center rounded-full border-2",
                got
                  ? "border-gilt text-gilt"
                  : "border-rule-strong text-ink-muted",
              )}
            >
              <Icon aria-hidden className="size-5" strokeWidth={1.75} />
            </span>
            <span
              className={cn(
                "line-clamp-3 font-reading text-sm leading-tight",
                !got && "text-ink-muted",
              )}
            >
              {a.title}
            </span>
          </span>
        ),
      };
    });
}

/**
 * One of the three at-a-glance numbers with a small fan of three cards above
 * it (Rob, 2026-12-07): what is earned in colour on top, then what is still
 * to come, muted. The whole column links to its page.
 */
function Glance({
  href,
  value,
  label,
  fan,
}: {
  href: string;
  value: number;
  label: string;
  fan: FanItem[];
}) {
  // the first item in the middle, on top
  const order = [1, 0, 2].filter((i) => i < fan.length);
  const mid = (order.length - 1) / 2;
  return (
    <li>
      <Link
        href={href}
        className="group flex flex-col items-center rounded-lg pb-2 text-center focus-visible:outline-2 focus-visible:outline-focus"
      >
        <span
          aria-hidden
          className="relative block h-32 w-full overflow-hidden sm:h-44"
        >
          <span className="absolute inset-x-0 top-2 flex origin-top scale-[0.62] justify-center transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none sm:scale-100">
            {order.map((i, k) => {
              const it = fan[i];
              const d = k - mid;
              return (
                <span
                  key={it.key}
                  className={cn(
                    "absolute top-0 overflow-hidden rounded-lg border border-rule bg-surface-raised shadow-raised",
                    it.card ? "w-28" : "w-24 sm:w-28",
                  )}
                  style={{
                    transform: `translateX(${d * 34}px) translateY(${Math.abs(d) * 8}px) rotate(${d * 9}deg)`,
                    zIndex: 10 - i,
                  }}
                >
                  {it.card ? (
                    it.face
                  ) : (
                    <span className="relative block aspect-[4/5]">
                      {it.face}
                    </span>
                  )}
                </span>
              );
            })}
          </span>
          <span className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-surface-raised to-transparent" />
        </span>
        <span className="relative -mt-5 block font-reading text-4xl leading-none tabular-nums sm:text-5xl">
          {value}
        </span>
        <span className="block mt-1.5 font-ui text-sm text-balance text-ink-muted group-hover:text-ink">
          {label}
        </span>
      </Link>
    </li>
  );
}

function HubRow({
  href,
  icon: Icon,
  title,
  detail,
  badge,
  sketch,
  children,
}: {
  href: string;
  icon: LucideIcon;
  /** A placeholder-hub-<sketch> medallion in place of the bare icon. */
  sketch?: string;
  title: string;
  detail: string;
  badge?: number;
  children?: ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex min-h-16 items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus sm:px-6"
      >
        {sketch ? (
          // Its sketch medallion (Rob, 2026-12-08: "can get some sketches for
          // the categories there"), a stand-in that follows the AI art
          // setting: with it off, the row's own icon shows instead.
          <span
            aria-hidden
            className="relative size-11 shrink-0 rounded-full p-[1.5px]"
            style={{ background: "var(--medallion-canvas)" }}
          >
            <Image
              src={`/art/portraits/placeholder-hub-${sketch}-medallion.webp`}
              alt=""
              width={44}
              height={44}
              sizes="44px"
              className="block size-full rounded-full object-cover"
            />
            <span
              data-ai-art-icon
              className="absolute inset-0 items-center justify-center rounded-full border border-rule-strong bg-surface text-ink-muted"
            >
              <Icon className="size-5" strokeWidth={1.5} />
            </span>
          </span>
        ) : (
          <span
            aria-hidden
            className="flex size-11 shrink-0 items-center justify-center rounded-full border border-rule-strong bg-surface text-ink-muted shadow-[inset_0_0_0_3px_var(--color-surface-raised),inset_0_0_0_4px_var(--color-rule)]"
          >
            <Icon className="size-5" strokeWidth={1.5} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 font-reading text-xl leading-tight">
            {title}
            {badge !== undefined && (
              <span className="inline-flex min-w-6 items-center justify-center rounded-pill bg-ink px-1.5 font-ui text-xs leading-6 text-on-ink tabular-nums">
                {badge}
              </span>
            )}
          </span>
          <span className="mt-0.5 block font-ui text-sm text-ink-muted">
            {detail}
          </span>
        </span>
        {children && (
          <span aria-hidden className="hidden shrink-0 -space-x-2 sm:flex">
            {children}
          </span>
        )}
        <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-muted" />
      </Link>
    </li>
  );
}

function Thumb({
  portrait,
  locked,
  current,
}: {
  portrait?: string;
  locked: boolean;
  current: boolean;
}) {
  return (
    <span
      className={cn(
        "flex rounded-full bg-surface-raised ring-2 ring-surface-raised",
        // you are here: on top of its neighbours, so the whole ring shows
        current && "relative z-10 ring-ink",
      )}
      title={current ? "You are here" : undefined}
    >
      {portrait ? (
        <Portrait
          id={portrait}
          size={40}
          variant="medallion"
          locked={locked}
          alt=""
          ring={false}
        />
      ) : (
        <PortraitPlaceholder size={40} variant="medallion" />
      )}
    </span>
  );
}

function FaceThumb({ src }: { src: string }) {
  return (
    <span className="relative size-10 overflow-hidden rounded-full bg-surface-raised ring-2 ring-surface-raised">
      <Image src={src} alt="" fill sizes="40px" className="object-cover" />
    </span>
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
      className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem]"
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
          <h2 id="where" className="type-ui-heading text-ink">
            You are here
          </h2>
          <p className="mt-1 type-headline-s">{s.headline}</p>
          <p className="mt-2 font-reading text-lg leading-relaxed">{s.text}</p>
          <QuoteBlock quote={quoteView(s.quote)} className="mt-4" />
        </div>
      </div>

      <div className="space-y-4">
        <div className={CARD}>
          <p className="type-ui-label-s text-ink-muted">Experience</p>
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
            <p className="type-kicker text-ink">Pick up where you left off</p>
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
      <RuledHeading id="road">Stations</RuledHeading>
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
  // The folded books mount only once opened: each shelf fetches its deck.
  const [allOpen, setAllOpen] = useState(false);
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
      <ul className="mt-4 grid grid-cols-[repeat(auto-fill,240px)] justify-center gap-x-6 gap-y-8 sm:justify-start">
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
          <details
            className="group"
            onToggle={(e) => setAllOpen(e.currentTarget.open)}
          >
            <summary className="cursor-pointer font-ui text-ink-muted underline underline-offset-4">
              {started.length > 0
                ? `Cards still to find in ${notYet.length} more ${notYet.length === 1 ? "book" : "books"}`
                : `See the cards in all ${notYet.length} books`}
            </summary>
            {allOpen && (
              <div className="mt-6 space-y-10">{notYet.map(shelf)}</div>
            )}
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
      <RuledHeading id="books">Key ideas by book</RuledHeading>
      <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

const DAY_LETTER = ["S", "M", "T", "W", "T", "F", "S"];

/**
 * The streak beside the hub's title (Rob, 2026-12-07): the count, the last
 * seven days with a run of active days joined into a chain and today ringed
 * in gold, the longest run, and the progress file (save, load) as a footer.
 */
function StreakBadge({ j }: { j: Journey }) {
  const active = new Set(j.days);
  const days: Day[] = Array.from({ length: 7 }, (_, i) =>
    addDays(j.today, i - 6),
  );
  const n = j.streak.current;
  const on = days.map((d) => active.has(d));
  const FOOT =
    "inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 text-xs text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus";
  return (
    <aside
      aria-label="Streak and progress file"
      className="w-64 shrink-0 overflow-hidden rounded-lg border border-rule bg-surface-raised font-ui shadow-sm"
    >
      <div className="px-4 pt-3 pb-3">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2">
            <Flame
              aria-hidden
              className={cn("size-6", n > 0 ? "text-gilt" : "text-ink-muted")}
            />
            <span className="font-reading text-3xl leading-none tabular-nums">
              {n}
            </span>
            <span className="text-sm leading-tight text-ink-muted">
              {n === 1 ? "day" : "days"}
              <br />
              in a row
            </span>
          </p>
          <p className="text-right text-xs leading-tight text-ink-muted">
            Best
            <span className="block font-reading text-lg text-ink tabular-nums">
              {j.streak.longest}
            </span>
          </p>
        </div>
        <ol
          aria-label={`The last seven days: active on ${on.filter(Boolean).length}`}
          className="mt-3 grid grid-cols-7"
        >
          {days.map((d, i) => {
            const today = i === 6;
            return (
              <li
                key={d}
                aria-hidden
                title={d}
                className="relative flex flex-col items-center gap-1"
              >
                {on[i] && i > 0 && on[i - 1] && (
                  <span className="absolute top-[0.4375rem] right-1/2 left-0 h-1 bg-ink" />
                )}
                {on[i] && i < 6 && on[i + 1] && (
                  <span className="absolute top-[0.4375rem] right-0 left-1/2 h-1 bg-ink" />
                )}
                <span
                  className={cn(
                    "relative size-[1.125rem] rounded-full border-2",
                    on[i]
                      ? "border-ink bg-ink"
                      : "border-rule bg-surface-raised",
                    today &&
                      "ring-2 ring-gilt ring-offset-2 ring-offset-surface-raised",
                  )}
                />
                <span
                  className={cn(
                    "text-[0.625rem]",
                    today ? "font-semibold text-ink" : "text-ink-muted",
                  )}
                >
                  {DAY_LETTER[new Date(`${d}T12:00:00`).getDay()]}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="flex divide-x divide-rule border-t border-rule">
        <button type="button" onClick={downloadProgress} className={FOOT}>
          <Download aria-hidden className="size-3.5" />
          Save progress
        </button>
        <Link href="/journey/settings#your-data" className={FOOT}>
          <Upload aria-hidden className="size-3.5" />
          Load
        </Link>
      </div>
    </aside>
  );
}

/* ---------- awards ---------- */

const AWARD_KIND: Record<Award["kind"], string> = {
  habit: "Habit",
  book: "Book",
  "deep-dive": "Deep dive",
  path: "Path",
  bookmark: "Stamp",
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
    <p className="flex items-center gap-2 type-ui-caption text-ink-muted tabular-nums">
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

/* ---------- notes and highlights ---------- */

/** "3 notes · 5 highlights · 1 saved", or a nudge when there are none. */
function marksDetail(marks: MarkRecord[]) {
  if (!marks.length) return "Tap a verse while you read to keep it here";
  const notes = marks.filter((m) => m.note).length;
  const lit = marks.filter((m) => m.tone).length;
  const saved = marks.filter((m) => !m.note && !m.tone).length;
  return [
    notes && `${notes} ${notes === 1 ? "note" : "notes"}`,
    lit && `${lit} ${lit === 1 ? "highlight" : "highlights"}`,
    saved && `${saved} saved`,
  ]
    .filter(Boolean)
    .join(" · ");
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
  back?: DeckArt;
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
  backs,
}: {
  j: Journey;
  data: JourneyData;
  faces: CardFaceDisplay[];
  backs: Record<string, DeckStandins>;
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
    const art = award?.art ?? (card && { src: card.src, focus: 50 });
    // With AI art set to sketches or off, the back shows the book's era
    // sketch or its openly licensed painting instead; a book with no AI
    // back yet shows the painting (else the sketch) for everyone (Rob,
    // 2026-12-08: "some books are missing").
    const stand = backs[id] ?? {};
    return {
      info,
      book: j.bible.find((b) => b.id === id)!,
      award,
      deck: of.find((a) => a.rule.type === "book-complete"),
      arcs: of.filter((a) => a.rule.type === "bible-arc"),
      back: art
        ? { ...art, ...stand }
        : (stand.cc ??
          (stand.sketch ? { src: stand.sketch, focus: 50 } : undefined)),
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
        in the Bible reader and write a short closing reflection, and its stamp
        joins the deck. In Scholar mode the book test earns a bronze, silver or
        gold seal. Long books have stamps for their arcs along the way.{" "}
        {done > 0 && `${done} of ${shelf.length} books read.`}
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
  // A book with a quiz for every chapter earns a seal by its test, not a stamp.
  const test = j.facts.bookTests?.get(book.id);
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
              tier: test?.tier,
              tested: !!test,
            }}
          />
        </Link>
        <div className="min-w-0 pt-2">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 type-kicker text-ink">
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
          label={test ? "Seal" : "Stamp"}
          got={gotMark}
          text={
            gotMark
              ? test?.tier
                ? `${TIER_LABEL[test.tier].toLowerCase()}, the book test passed`
                : "the whole book read"
              : stretchSteps(book)
          }
        />
      </dl>
      {arcs.length > 0 && (
        <ul aria-label={`Arcs of ${info.name}`} className="mt-4 space-y-2">
          {arcs.map((a) => {
            if (a.rule.type !== "bible-arc") return null;
            const gotArc = earned.has(a.id);
            const { from, to } = a.rule;
            return (
              <li key={a.id} className="flex items-center gap-3">
                <BookAward
                  book={`${info.name} ${from}`}
                  label={`${from}–${to}`}
                  earned={gotArc}
                  size={40}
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

/** Saves this browser's progress as a dated JSON file. */
function downloadProgress() {
  const now = Date.now();
  const blob = new Blob([exportProgress(now)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `myrtle-progress-${localDay(now)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function YourData({ data }: { data: JourneyData }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [message, setMessage] = useState<{
    error: boolean;
    text: string;
  } | null>(null);

  function download() {
    downloadProgress();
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
