"use client";

import { CloseButton } from "@/components/myrtle/close-button";
/**
 * The journey's things on /tfl/design-system (Rob, 2026-12-13: "design doesn't have
 * books, passports, or decks, awards, key ideas, reading mode, atlas mode, or
 * any of the celebrations"): the real components, stepped through their
 * states with the one States switcher. Whole screens (the reader, the Atlas,
 * a book's key ideas) are framed live, loaded only on request.
 */
import { useRef, useState, type ReactNode } from "react";
import { BookAward } from "@/components/myrtle/book-stamp";
import { MiniPassport } from "@/components/passport/passport-modal";
import { FlipPassport } from "@/components/passport/flip-passport";
import { ARCS } from "@/components/passport/arcs";
import { PathStamp, PassportSeal } from "@/components/passport/awards";
import { PassportCelebration } from "@/components/progress/passport-celebration";
import { StepStampCelebration } from "@/components/progress/step-stamp-celebration";
import { DeckCelebration } from "@/components/progress/deck-celebration";
import { CardCelebration } from "@/components/progress/card-celebration";
import { DeckButton } from "@/components/progress/deck-button";
import { BookButton } from "@/components/progress/book-button";
import { DeckShelf } from "@/components/progress/deck-shelf";
import { AwardBadge, TIER_NAMES } from "@/components/progress/award-badge";
import { BibleAwards } from "@/components/progress/bible-awards";
import {
  PlanFailed,
  PlanSkeleton,
  ReadingPlan,
  type PlanOpen,
} from "@/components/progress/reading-plan";
import { cn } from "@/lib/cn";
import { PANEL_RAISED } from "@/lib/ui";
import { DeckSets } from "@/components/progress/deck-sets";
import { BOOKS, bookSlug, type Testament } from "@/lib/bible/books";
import { SECTIONS } from "@/lib/bible/sections";
import { deckSets } from "@/lib/progress/deck-sets";
import { panelOf } from "@/components/progress/bible-panel";
import { bibleAwards, sectionAwards } from "@/lib/progress/bible-awards";
import { TIERS, type Tier } from "@/lib/tiers";
import { deckAwards, type DeckLevel } from "@/lib/progress/deck-awards";
import { USAGE_AWARDS } from "@/components/progress/usage-awards";
import {
  BookCover,
  type BookWon,
  type CoverBook,
} from "@/components/progress/journey-row";
import { LevelLine, PortraitPicker } from "@/app/(site)/journey/levels-header";
import { addDays } from "@/lib/progress/dates";
import { useToday } from "@/lib/progress/hooks";
import {
  EMPTY_PROGRESS,
  normalize,
  type PlanRecord,
  type ProgressState,
} from "@/lib/progress/model";
import type { PathInfo } from "@/lib/progress/path";
import { LEVELS, XP_AT, levelFor } from "@/lib/progress/levels";
import type { CardFaceDisplay } from "@/lib/card-faces";
import type { CardBackView } from "@/lib/content/card-back";
import { Button } from "@/components/myrtle/button";
import { Segmented } from "@/components/myrtle/segmented";
import { Book, Celebrate, STATES, STEPS } from "./book-states";
import { States } from "./kit";

const CAPTION = "mt-2 font-ui text-xs text-ink-muted";
const STOPS = ARCS.reduce((n, a) => n + a.stops.length, 0);
const SEALS = ["bronze", "silver", "gold"] as const;

/**
 * My Journey's header: the reader's portrait (pressed, their name and every
 * portrait their levels open) and their level, place and the way to the next.
 * Seventeen levels named for the road's places, each gap 15 XP more than the last.
 */
export function JourneyHeaderSpecimen() {
  const at = (xp: number) => (
    <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
      <PortraitPicker level={levelFor(xp)} preview />
      <div className="min-w-0 flex-1">
        <p className="type-headline-l">Your journey</p>
        <LevelLine xp={xp} />
      </div>
    </div>
  );
  return (
    <div>
      <States
        label="Level"
        initial="mid"
        states={[
          { id: "new", label: "Just begun", node: at(0) },
          { id: "mid", label: "Level 4", node: at(229) },
          { id: "named", label: "Level 10", node: at(XP_AT[9] + 40) },
          { id: "last", label: "Last level", node: at(XP_AT[16] + 10) },
        ]}
      />
      <ol className="mt-6 grid grid-cols-1 gap-x-6 gap-y-1 font-ui text-sm sm:grid-cols-2">
        {LEVELS.map((lv, i) => (
          <li
            key={XP_AT[i]}
            className="flex justify-between gap-3 border-b border-rule py-1.5"
          >
            <span>
              {i + 1}. {lv.place}
            </span>
            <span className="text-ink-muted tabular-nums">
              {XP_AT[i]} XP · {lv.portraits.length}
            </span>
          </li>
        ))}
      </ol>
      <p className={CAPTION}>
        The second number is how many portraits each level opens. Named people
        from level 10; never Jesus or God.
      </p>
    </div>
  );
}

/**
 * ReadingPlan in each of its moments, from made-up progress and the real
 * content. Inert: a press here must not start a plan in this browser.
 */
export function ReadingPlanSpecimen({ paths }: { paths: PathInfo[] }) {
  const today = useToday();
  if (!today) return null;
  const began = addDays(today, -2);
  const away = addDays(today, -6);
  // day 3 of the New Testament in two months, this many chapters read
  const at = (read: number, start = began, more: Partial<PlanRecord> = {}) =>
    normalize({
      ...EMPTY_PROGRESS,
      chapters: Array.from({ length: read }, (_, i) => ({
        book: "matthew",
        chapter: i + 1,
        read: true,
        at: i + 1,
        day: addDays(start, Math.min(2, Math.floor(i / 4.5))),
      })),
      plans: [
        {
          id: "specimen",
          seq: 1,
          what: ["testament:nt"],
          start,
          end: addDays(start, 59),
          begun: [1, 1],
          at: 1,
          day: start,
          ...more,
        },
      ],
    });
  const show = (progress: ProgressState, open: PlanOpen | null) => (
    <div inert>
      <ReadingPlan
        progress={progress}
        today={today}
        paths={paths}
        open={open}
      />
    </div>
  );
  const panel = (node: ReactNode) => (
    <div inert className={cn(PANEL_RAISED, "@container overflow-hidden")}>
      {node}
    </div>
  );
  return (
    <States
      label="Reading plan"
      states={[
        { id: "choose", label: "Choose", node: show(EMPTY_PROGRESS, null) },
        { id: "setup", label: "Set up", node: show(EMPTY_PROGRESS, "nt") },
        { id: "own", label: "Your own", node: show(EMPTY_PROGRESS, "own") },
        { id: "today", label: "Today", node: show(at(10), null) },
        { id: "done", label: "Done today", node: show(at(12), null) },
        { id: "back", label: "Welcome back", node: show(at(12, away), null) },
        { id: "change", label: "Change plan", node: show(at(10), "change") },
        {
          id: "paused",
          label: "Paused",
          node: show(at(12, away, { paused: addDays(today, -3) }), null),
        },
        {
          id: "loading",
          label: "Loading",
          node: panel(<PlanSkeleton moment="today" />),
        },
        {
          id: "loading-setup",
          label: "Loading a set-up",
          node: panel(<PlanSkeleton moment="setup" />),
        },
        {
          id: "failed",
          label: "Can’t load",
          node: panel(<PlanFailed retry={() => {}} />),
        },
      ]}
    />
  );
}

/**
 * BookCover, one book of each kind: the hardback in its spine's leather, its
 * name in foil with the kind's small words ("the gospel of", "a letter to
 * the") and the kind's framing, the era mark inside it.
 */
export function CoverKindsSpecimen({
  books,
}: {
  books: Array<{ book: CoverBook; kind: string }>;
}) {
  const row = (read: number, won?: BookWon) => (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
      {books.map(({ book, kind }) => (
        <li key={book.osis} className="flex flex-col items-center">
          <BookCover s={book} read={read} of={10} width={96} won={won} />
          <span className={CAPTION}>{kind}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <States
      label="Book covers"
      initial="reading"
      states={[
        { id: "new", label: "Not begun", node: row(0) },
        { id: "reading", label: "Being read", node: row(4) },
        { id: "done", label: "Finished", node: row(10, "stamp") },
        { id: "gold", label: "Gold seal", node: row(10, "gold") },
      ]}
    />
  );
}

/** A book on the shelf, from unread to a gold seal. */
export function BookSpecimen() {
  return (
    <States
      label="Book"
      initial="1"
      states={STATES.map((st, i) => ({
        id: String(i),
        label: st.label.replace(/ \(.*\)$/, "").replace(" seal", ""),
        node: (
          <ul className="flex">
            <Book st={st} i={i} />
          </ul>
        ),
      }))}
    />
  );
}

/** A path's passport on the shelf, and open. */
export function PassportSpecimen() {
  const mini = (got: number, won?: BookWon, seal?: (typeof SEALS)[number]) => (
    <div className="flex flex-col items-start">
      <MiniPassport
        name="Whole Story"
        got={got}
        of={STOPS}
        openAt={1}
        width={108}
        won={won}
        seal={seal}
      />
      <p className={CAPTION}>
        {got} of {STOPS} stamps · tap to open
      </p>
    </div>
  );
  return (
    <States
      label="Passport"
      initial="going"
      states={[
        { id: "new", label: "Not started", node: mini(0) },
        { id: "going", label: "In progress", node: mini(5) },
        { id: "stamp", label: "Explorer", node: mini(STOPS, "stamp") },
        ...SEALS.map((t) => ({
          id: t,
          label: t[0].toUpperCase() + t.slice(1),
          node: mini(STOPS, t, t),
        })),
        {
          id: "open",
          label: "Open",
          node: (
            <div className="overflow-x-auto">
              <FlipPassport bare openAt={2} />
            </div>
          ),
        },
      ]}
    />
  );
}

/** One book's deck on its section's shelf: none collected, some, all. */
export function DeckSpecimen({
  faces,
  back,
}: {
  faces: CardFaceDisplay[];
  back: CardBackView;
}) {
  const standing = (n: number, explorer = false) =>
    new Map(
      faces
        .slice(0, n)
        .map((f, i) => [
          f.idea,
          explorer
            ? { explorer: true as const }
            : { strength: i % 4, practice: i === 1 },
        ]),
    );
  const shelf = (n: number, won?: DeckLevel) => (
    <DeckShelf
      faces={faces}
      backs={{ [back.book]: back }}
      standing={standing(n, won === "stamp")}
      levels={new Map(won && [[back.book, won]])}
    />
  );
  return (
    <States
      label="Deck"
      initial="some"
      states={[
        { id: "none", label: "None collected", node: shelf(0) },
        {
          id: "some",
          label: "Some",
          node: shelf(Math.ceil(faces.length / 2)),
        },
        {
          id: "explorer",
          label: "All, Explorer",
          node: shelf(faces.length, "stamp"),
        },
        ...TIERS.map((t) => ({
          id: t,
          label: `All, ${t}`,
          node: shelf(faces.length, t),
        })),
      ]}
    />
  );
}

/** The Bible's awards with these testaments read, and perhaps reflected on and tested. */
const bible = (read: Testament[] = [], reflected = false, test?: Tier) => {
  const books = BOOKS.filter((b) => read.includes(b.testament)).map((b) => ({
    id: bookSlug(b),
    chaptersRead: b.chapters,
    chaptersTotal: b.chapters,
    reflected,
  }));
  return panelOf(
    ARCS.map((a, i) => ({
      title: a.title,
      steps: a.stops.length,
      stamped: i < read.length * 3.5 ? a.stops.length : 0,
      earned: i < read.length * 3.5,
    })),
    bibleAwards(books, { OT: test, NT: test }),
    sectionAwards(books),
  );
};

/** The deck sets with these books' decks complete, five cards to a deck. */
const setsWith = (complete: readonly string[]) =>
  deckSets(
    {
      books: BOOKS.map((b) => ({
        id: bookSlug(b),
        title: b.name,
        ideas: [],
        questions: [],
        cards: [1, 2, 3, 4, 5].map((n) => ({
          idea: `${bookSlug(b)}-${n}`,
          quiz: "",
          questions: ["q"],
        })),
      })),
    },
    complete.flatMap((b) =>
      [1, 2, 3, 4, 5].map((n) => ({ idea: `${b}-${n}` })),
    ),
  );
/** The Decks panel with these books' decks complete, at this level. */
const decksWith = (complete: readonly string[], level: DeckLevel = "stamp") => {
  const sets = setsWith(complete);
  return {
    sets,
    awards: deckAwards(sets, new Map(complete.map((b) => [b, level]))),
  };
};
const WISDOM = SECTIONS.find((s) => s.name === "Wisdom")!.books.map(bookSlug);

/** The marks a reader earns: book stamps and seals, path stamps and seals, and the usage badges. */
export function AwardSpecimen({
  backs,
}: {
  backs: Record<string, CardBackView>;
}) {
  const [kind, setKind] = useState("book");
  const group = USAGE_AWARDS[0];
  const rows: Record<string, ReactNode> = {
    book: (
      <States
        label="Book award"
        initial="stamp"
        states={[
          {
            id: "locked",
            label: "Not yet",
            node: <BookAward book="Ruth" earned={false} size={140} />,
          },
          {
            id: "stamp",
            label: "Explorer stamp",
            node: <BookAward book="Ruth" earned size={140} />,
          },
          ...SEALS.map((t) => ({
            id: t,
            label: `${t[0].toUpperCase()}${t.slice(1)} seal`,
            node: <BookAward book="Ruth" earned tested tier={t} size={140} />,
          })),
        ]}
      />
    ),
    bible: (
      <States
        label="Bible awards"
        initial="reflected"
        states={[
          {
            id: "none",
            label: "Not yet",
            node: <BibleAwards panel={bible()} />,
          },
          {
            id: "nt",
            label: "New Testament read",
            node: <BibleAwards panel={bible(["NT"])} />,
          },
          {
            id: "hidden",
            label: "Unearned hidden",
            node: <BibleAwards panel={bible(["NT"])} hideUnearned />,
          },
          {
            id: "hidden-none",
            label: "Unearned hidden, nothing earned",
            node: <BibleAwards panel={bible()} hideUnearned />,
          },
          {
            id: "reflected",
            label: "Read and reflected on",
            node: <BibleAwards panel={bible(["OT", "NT"], true)} />,
          },
          {
            id: "gold",
            label: "Every tier",
            node: <BibleAwards panel={bible(["OT", "NT"], true, "gold")} />,
          },
        ]}
      />
    ),
    decks: (
      <States
        label="Deck sets"
        initial="some"
        states={[
          {
            id: "none",
            label: "Not yet",
            node: <DeckSets {...decksWith([])} backs={backs} />,
          },
          {
            id: "some",
            label: "One complete",
            node: (
              <DeckSets
                {...decksWith(["genesis", "exodus", "leviticus", ...WISDOM])}
                backs={backs}
              />
            ),
          },
          {
            id: "hidden",
            label: "Unearned hidden",
            node: (
              <DeckSets
                {...decksWith(["genesis", "exodus", "leviticus", ...WISDOM])}
                backs={backs}
                hideUnearned
              />
            ),
          },
          {
            id: "all",
            label: "Every deck gold",
            node: (
              <DeckSets
                {...decksWith(BOOKS.map(bookSlug), "gold")}
                backs={backs}
              />
            ),
          },
          {
            id: "nt",
            label: "New Testament bronze",
            node: (
              <DeckSets
                {...decksWith(
                  BOOKS.filter((b) => b.testament === "NT").map(bookSlug),
                  "bronze",
                )}
                backs={backs}
              />
            ),
          },
        ]}
      />
    ),
    path: (
      <States
        label="Path award"
        initial="stamp"
        states={[
          {
            id: "empty",
            label: "Not yet",
            node: (
              <PathStamp
                id="whole-story"
                name="Whole Story"
                ink="#7a2a22"
                state="empty"
              />
            ),
          },
          {
            id: "stamp",
            label: "Step stamp",
            node: (
              <PathStamp id="whole-story" name="Whole Story" ink="#7a2a22" />
            ),
          },
          ...SEALS.map((t) => ({
            id: t,
            label: `${t[0].toUpperCase()}${t.slice(1)} seal`,
            node: <PassportSeal id={`ws-${t}`} label="Whole Story" tier={t} />,
          })),
        ]}
      />
    ),
    usage: (
      <div className="flex flex-wrap items-end gap-6">
        <div className="flex flex-col items-center">
          <AwardBadge icon={group.icon} tier={1} got={false} hue={group.hue} />
          <p className={CAPTION}>Not yet</p>
        </div>
        {([1, 2, 3, 4] as const).map((t) => (
          <div key={t} className="flex flex-col items-center">
            <AwardBadge icon={group.icon} tier={t} hue={group.hue} />
            <p className={CAPTION}>
              {TIER_NAMES[t]} · {group.steps[t - 1][1]}
            </p>
          </div>
        ))}
      </div>
    ),
  };
  return (
    <div>
      <Segmented
        size="sm"
        label="Award kind"
        options={[
          { value: "book", label: "Books" },
          { value: "bible", label: "The Bible" },
          { value: "decks", label: "Decks" },
          { value: "path", label: "Passports" },
          { value: "usage", label: "Habits" },
        ]}
        value={kind}
        onChange={setKind}
      />
      <div className="mt-5">{rows[kind]}</div>
    </div>
  );
}

/** Each celebration, played on request from where its thing sits. */
export function CelebrationSpecimen({
  faces,
  back,
}: {
  faces: CardFaceDisplay[];
  back: CardBackView;
}) {
  const [kind, setKind] = useState("book");
  return (
    <div>
      <Segmented
        size="sm"
        label="Celebration"
        options={[
          { value: "book", label: "Book won" },
          { value: "step", label: "Step stamped" },
          { value: "passport", label: "Passport won" },
          { value: "deck", label: "Deck won" },
          { value: "card", label: "Card earned" },
        ]}
        value={kind}
        onChange={setKind}
      />
      <div className="mt-6">
        {kind === "book" && (
          <ul className="flex flex-wrap gap-x-6 gap-y-10">
            {STEPS.map((st, i) => (
              <Celebrate key={st.label} st={st} i={i} />
            ))}
          </ul>
        )}
        {kind === "step" && <StepPlay />}
        {kind === "passport" && <PassportPlay />}
        {kind === "deck" && <DeckPlay faces={faces} back={back} />}
        {kind === "card" && <CardPlay face={faces[0]} back={back} />}
      </div>
    </div>
  );
}

/** The card's moment, landing on the little deck of the top controls. */
function CardPlay({
  face,
  back,
}: {
  face: CardFaceDisplay;
  back: CardBackView;
}) {
  const [on, setOn] = useState(false);
  return (
    <div className="flex items-center gap-4">
      <Button size="sm" variant="secondary" onClick={() => setOn(true)}>
        Earn a card
      </Button>
      <span className="flex items-center gap-1 type-ui-caption text-ink-muted">
        The deck in the top controls
        <DeckButton book={face.book} />
      </span>
      {/* the Bible reader's: the book itself, its donut counting each
        chapter's read, quiz and reflected marks; a tap opens OpeningBook */}
      <span className="flex items-center gap-1 type-ui-caption text-ink-muted">
        The book in the Bible reader
        <BookButton book={face.book} />
      </span>
      {on && (
        <CardCelebration
          face={face}
          back={back}
          caption={{
            title: "You earned the card",
            line: `“${face.title}” is in your ${face.bookTitle} deck now.`,
          }}
          onClose={() => setOn(false)}
        />
      )}
    </div>
  );
}

/** The steps to stamp: one on a left page, an arc's last (its visa follows), one on a right page. */
const STEP_PLAYS = [
  { stop: "sinai", label: "A step" },
  { stop: "egypt", label: "An arc's last step" },
  { stop: "judges", label: "A right-hand page" },
];

/** One step's stamp, lifted from a little passport the size of the top controls'. */
function StepPlay() {
  const spot = useRef<HTMLDivElement>(null);
  const [play, setPlay] = useState<{
    stop: string;
    origin: HTMLElement | null;
  } | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div ref={spot}>
        <MiniPassport
          name="Whole Story"
          got={7}
          of={STOPS}
          openAt={1}
          tilt={0}
          width={22}
        />
      </div>
      {STEP_PLAYS.map(({ stop, label }) => (
        <Button
          key={stop}
          size="sm"
          variant="secondary"
          onClick={() => setPlay({ stop, origin: spot.current })}
        >
          {label}
        </Button>
      ))}
      {play && (
        <StepStampCelebration
          id="whole-story"
          title="Whole Story"
          arcs={ARCS.map((a) => ({
            ...a,
            stops: a.stops.map((x) =>
              x.id === play.stop ? { ...x, got: true } : x,
            ),
          }))}
          stop={play.stop}
          share={7 / STOPS}
          caption={{
            title: "Wilderness, stamped",
            line: "Its stamp is in your passport for The Whole Story.",
          }}
          origin={play.origin}
          onClose={() => setPlay(null)}
        />
      )}
    </div>
  );
}

function PassportPlay() {
  const spot = useRef<HTMLDivElement>(null);
  const [to, setTo] = useState<BookWon | null>(null);
  const [origin, setOrigin] = useState<HTMLElement | null>(null);
  return (
    <div className="flex flex-wrap items-end gap-6">
      <div ref={spot}>
        <MiniPassport
          name="Whole Story"
          got={STOPS}
          of={STOPS}
          openAt={1}
          width={108}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {(["stamp", ...SEALS] as const).map((t) => (
          <Button
            key={t}
            size="sm"
            variant="secondary"
            onClick={() => {
              setOrigin(spot.current?.querySelector("button") ?? null);
              setTo(t);
            }}
          >
            {t === "stamp"
              ? "Explorer"
              : `${t[0].toUpperCase()}${t.slice(1)} seal`}
          </Button>
        ))}
      </div>
      {to && (
        <PassportCelebration
          id="whole-story"
          title="Whole Story"
          arcs={ARCS}
          to={to}
          caption={{
            title: "The Whole Story, stamped",
            line:
              to === "stamp"
                ? "Every step taken."
                : "You passed the path test.",
          }}
          origin={origin}
          onClose={() => setTo(null)}
        />
      )}
    </div>
  );
}

function DeckPlay({
  faces,
  back,
}: {
  faces: CardFaceDisplay[];
  back: CardBackView;
}) {
  const [explorer, setExplorer] = useState<boolean | null>(null);
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="secondary" onClick={() => setExplorer(true)}>
        Explorer (no questions)
      </Button>
      <Button size="sm" variant="secondary" onClick={() => setExplorer(false)}>
        Every card tested
      </Button>
      {explorer !== null && (
        <DeckCelebration
          back={back}
          cards={faces.map((face) => ({ face, explorer }))}
          won={explorer ? "stamp" : "gold"}
          caption={{
            title: `The ${back.name} deck, complete`,
            line: "Every card collected.",
          }}
          onClose={() => setExplorer(null)}
        />
      )}
    </div>
  );
}

/**
 * A whole screen, live in a frame at a phone's or a desk's width; loaded only
 * when asked, so the page stays light.
 */
export function ScreenSpecimen({
  label,
  screens,
}: {
  label: string;
  screens: Array<{
    id: string;
    label: string;
    src: string;
    /** Buttons to press inside the frame, in order, as each shows. */
    press?: string[];
  }>;
}) {
  const [on, setOn] = useState(false);
  const frame = (s: (typeof screens)[number], w: number, h: number) => (
    <div className="overflow-x-auto">
      <iframe
        title={label}
        src={s.src}
        loading="lazy"
        allow="autoplay"
        className="rounded-md border border-rule bg-page"
        style={{ width: w, height: h }}
        onLoad={
          s.press
            ? (e) => pressWhenShown(e.currentTarget, s.press ?? [])
            : undefined
        }
      />
    </div>
  );
  if (!on)
    return (
      <Button size="sm" onClick={() => setOn(true)}>
        Load {label.toLowerCase()}
      </Button>
    );
  // Closing unloads the frames, which stops any reading they play.
  return (
    <div className="relative">
      <CloseButton
        label={`Close ${label.toLowerCase()}`}
        onClick={() => setOn(false)}
        className="absolute top-0 right-0"
      />
      <States
        label={label}
        states={screens.flatMap((s) => [
          {
            id: `${s.id}-desk`,
            label: `${s.label} · desk`,
            node: frame(s, 1200, 760),
          },
          {
            id: `${s.id}-phone`,
            label: `${s.label} · phone`,
            node: frame(s, 390, 760),
          },
        ])}
      />
    </div>
  );
}

/**
 * Press buttons inside a (same-origin) frame until the last of them is
 * pressed, matched by the start of a button's label or text: the furthest
 * one showing is pressed, an earlier one at most every few seconds (the page
 * may not answer until it has hydrated). The Atlas offers Watch only while a
 * reading plays, so its frame presses Listen, then Watch. Gives up after 30s.
 */
function pressWhenShown(frame: HTMLIFrameElement, labels: string[]) {
  const doc = frame.contentDocument;
  if (!doc || !labels.length) return;
  const find = (label: string) => {
    const all = [...doc.querySelectorAll("button")].filter(
      (b) =>
        (b.getAttribute("aria-label") ?? "").startsWith(label) ||
        (b.textContent ?? "").trim().startsWith(label),
    );
    return all.find((b) => b.offsetParent !== null) ?? all[0];
  };
  let last = 0;
  const started = Date.now();
  const tick = window.setInterval(() => {
    if (Date.now() - started > 30_000) return window.clearInterval(tick);
    for (let i = labels.length - 1; i >= 0; i--) {
      const b = find(labels[i]);
      if (!b) continue;
      if (i === labels.length - 1) {
        window.clearInterval(tick);
        b.click();
      } else if (Date.now() - last > 3000) {
        last = Date.now();
        b.click();
      }
      return;
    }
  }, 400);
}
