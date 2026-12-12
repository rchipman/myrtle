"use client";

import { useCallback, useId, useRef, useState, type ReactNode } from "react";
import {
  BookA,
  Bookmark,
  CircleHelp,
  Clapperboard,
  Feather,
  Flame,
  Headphones,
  Highlighter,
  Lock,
  MapPin,
  NotebookPen,
  Pencil,
  type LucideIcon,
} from "lucide-react";
import {
  Popover,
  Poppable,
  type PopInfo,
} from "@/components/progress/progress-pop";
import {
  BookCover,
  GILT,
  Glance,
  PassportCard,
  CardMark,
  DeckCard,
  type BookWon,
  bookPop,
  pathPop,
  type PopBook,
  type PopPath,
} from "@/components/progress/journey-row";
import { spineSketch } from "@/components/myrtle/bookshelf";
import type { CardBackView } from "@/lib/content/card-back";
import {
  AwardBadge,
  TIER_NAMES,
  type BadgeTier,
} from "@/components/progress/award-badge";
import { Portrait } from "@/components/myrtle/portrait";
import { FixedFace } from "@/components/progress/card-face";
import { DeckCelebration } from "@/components/progress/deck-celebration";
import type { Arc } from "@/app/design/passport/arcs";
import { passportArcs } from "@/app/design/journey-passports/path-arcs";
import { PassportCelebration } from "@/components/progress/passport-celebration";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { cn } from "@/lib/cn";
import type { EraId } from "@/lib/story";
import { CARD } from "@/lib/ui";

/**
 * The levels: the road's seventeen places kept as their names, the road page
 * gone. XP steadier than the stations' (gaps of 40 rising by 15 a level, so
 * the last level is about 265 XP on, not 600). Each level unlocks two or
 * three portraits, not every one there is (Rob, 2026-12-12): places, themes
 * and people of the time first, named people from level 10 on. Never Jesus
 * or God (Rob: "never unlock jesus or god"). Draft picks from the art there is.
 */
const LEVELS: { place: string; title: string; portraits: string[] }[] = [
  {
    place: "Eden",
    title: "Wanderer",
    portraits: ["placeholder-theme-creation", "placeholder-theme-image-of-god"],
  },
  {
    place: "Ur",
    title: "Wanderer",
    portraits: ["placeholder-place-patriarchs", "placeholder-man-patriarchs"],
  },
  {
    place: "Canaan",
    title: "Pilgrim",
    portraits: ["placeholder-woman-patriarchs", "placeholder-theme-blessing"],
  },
  {
    place: "Egypt",
    title: "Pilgrim",
    portraits: ["placeholder-egyptian", "placeholder-theme-covenant"],
  },
  {
    place: "The Wilderness",
    title: "Pilgrim",
    portraits: ["placeholder-theme-law", "placeholder-artifact-altar"],
  },
  {
    place: "The Promised Land",
    title: "Traveler",
    portraits: [
      "placeholder-place-israel",
      "placeholder-theme-loyalty",
      "placeholder-artifact-harvest",
    ],
  },
  {
    place: "Jerusalem",
    title: "Traveler",
    portraits: ["placeholder-artifact-scroll", "placeholder-theme-hope"],
  },
  {
    place: "Exile in Babylon",
    title: "Traveler",
    portraits: ["placeholder-place-exile", "placeholder-babylonian"],
  },
  {
    place: "The Return",
    title: "Scribe",
    portraits: ["placeholder-theme-forgiveness", "placeholder-theme-faith"],
  },
  {
    place: "Bethlehem",
    title: "Scribe",
    portraits: ["sketch-noah", "sketch-abraham", "sketch-ruth"],
  },
  {
    place: "Galilee",
    title: "Scribe",
    portraits: ["sketch-joseph", "sketch-moses", "sketch-jonah"],
  },
  {
    place: "Jerusalem",
    title: "Messenger",
    portraits: ["sketch-david", "sketch-solomon", "sketch-jeremiah"],
  },
  {
    place: "Pentecost",
    title: "Messenger",
    portraits: [
      "sketch-mary",
      "sketch-john-the-baptist",
      "sketch-mary-magdalene",
    ],
  },
  {
    place: "Antioch",
    title: "Messenger",
    portraits: ["sketch-peter", "sketch-john-son-of-zebedee", "sketch-andrew"],
  },
  {
    place: "Ephesus",
    title: "Witness",
    portraits: ["sketch-barnabas", "sketch-timothy", "sketch-luke"],
  },
  {
    place: "Rome",
    title: "Witness",
    portraits: ["sketch-stephen", "sketch-paul"],
  },
  {
    place: "To the ends of the earth",
    title: "Storykeeper",
    portraits: [
      "sketch-jerusalem",
      "placeholder-theme-kingdom-of-god",
      "placeholder-theme-love",
    ],
  },
];
const XP_AT = LEVELS.map((_, i) => 40 * i + (15 * i * (i - 1)) / 2);
const MOCK_XP = 229;
const levelFor = (xp: number) => XP_AT.filter((x) => x <= xp).length;

type Habit = { id: string; title: string; got?: boolean };
type Group = {
  group: string;
  blurb: string;
  icon: LucideIcon;
  /** The illuminated step's colour. */
  hue: string;
  /** Not counted yet: would need a new tally in the progress file. */
  untracked?: boolean;
  items: Habit[];
};
const tiers = (id: string, steps: [number, string][], gotUpTo = 0): Habit[] =>
  steps.map(([n, title], i) => ({ id: `${id}-${n}`, title, got: i < gotUpTo }));

/**
 * Awards for using Myrtle (Rob, 2026-12-12): "streaks, time spent
 * listening, time spent in watch mode, notes, highlights, reflections, tests
 * taken/questions answered (even if they were wrong), glossary entries
 * read/visited, atlas places clicked into". Three or four steps each. Draft
 * numbers.
 */
const AWARDS: Group[] = [
  {
    group: "Days in a row",
    hue: "#7a2a22",
    blurb: "Coming back, day after day",
    icon: Flame,
    items: tiers(
      "streak",
      [
        [3, "Three days"],
        [7, "A week"],
        [30, "A month"],
        [100, "A hundred days"],
      ],
      4,
    ),
  },
  {
    group: "Listening",
    hue: "#24406e",
    blurb: "Time spent hearing the Bible read",
    icon: Headphones,
    untracked: true,
    items: tiers(
      "listen",
      [
        [1, "First hour"],
        [10, "Ten hours"],
        [50, "Fifty hours"],
        [100, "A hundred hours"],
      ],
      1,
    ),
  },
  {
    group: "Watching",
    hue: "#4b2a5e",
    blurb: "Time spent in Watch mode",
    icon: Clapperboard,
    untracked: true,
    items: tiers("watch", [
      [1, "First hour"],
      [10, "Ten hours"],
      [25, "Twenty-five hours"],
      [50, "Fifty hours"],
    ]),
  },
  {
    group: "Questions answered",
    hue: "#1f5a52",
    blurb: "Every answer counts, right or wrong",
    icon: CircleHelp,
    items: tiers(
      "answers",
      [
        [10, "Ten questions"],
        [100, "A hundred"],
        [500, "Five hundred"],
        [1000, "A thousand"],
      ],
      3,
    ),
  },
  {
    group: "Reflections",
    hue: "#5e3b22",
    blurb: "Thoughts written down at the end of a path step",
    icon: Feather,
    items: tiers("reflections", [
      [1, "A first reflection"],
      [10, "Ten reflections"],
      [50, "Fifty reflections"],
      [100, "A hundred reflections"],
    ]),
  },
  {
    group: "Notes",
    hue: "#2f4a2a",
    blurb: "Notes in the margin",
    icon: NotebookPen,
    items: tiers(
      "notes",
      [
        [1, "A first note"],
        [10, "Ten notes"],
        [50, "Fifty notes"],
        [100, "A hundred notes"],
      ],
      1,
    ),
  },
  {
    group: "Highlights",
    hue: "#8a5a12",
    blurb: "Verses marked in colour",
    icon: Highlighter,
    items: tiers(
      "highlights",
      [
        [1, "A first highlight"],
        [10, "Ten highlights"],
        [50, "Fifty highlights"],
        [100, "A hundred highlights"],
      ],
      1,
    ),
  },
  {
    group: "Saved verses",
    hue: "#6b1f3a",
    blurb: "Verses kept to come back to",
    icon: Bookmark,
    items: tiers("saved", [
      [1, "A first saved verse"],
      [10, "Ten saved verses"],
      [50, "Fifty saved verses"],
      [100, "A hundred saved verses"],
    ]),
  },
  {
    group: "Words looked up",
    hue: "#2a3f4f",
    blurb: "Glossary entries opened",
    icon: BookA,
    untracked: true,
    items: tiers(
      "glossary",
      [
        [10, "Ten words"],
        [50, "Fifty words"],
        [150, "A hundred and fifty"],
        [300, "Three hundred"],
      ],
      1,
    ),
  },
  {
    group: "Places visited",
    hue: "#3d5a1f",
    blurb: "Places opened on the Atlas",
    icon: MapPin,
    untracked: true,
    items: tiers("atlas", [
      [10, "Ten places"],
      [50, "Fifty places"],
      [100, "A hundred places"],
      [200, "Two hundred places"],
    ]),
  },
];
const AWARD_TOTAL = AWARDS.reduce((n, g) => n + g.items.length, 0);
const AWARD_GOT = AWARDS.reduce(
  (n, g) => n + g.items.filter((a) => a.got).length,
  0,
);

/** A spine as the Read page and homepage shelf draw it (bookshelf.tsx). */
export type MockSpine = {
  osis: string;
  name: string;
  height: number;
  width: number;
  /** Its era, whose mark its deck and cover carry. */
  era?: EraId;
  /** Its kind (law, history, letters...), which picks its cover's words and framing. */
  genre?: string;
};

/** One sketched spine; a red ribbon while part read, dim until begun. */

function ShelfSpine({
  s,
  i,
  read,
  of,
  pop,
}: {
  s: MockSpine;
  i: number;
  read: number;
  of: number;
  pop?: PopInfo;
}) {
  const art = spineSketch(s.osis, s.name, s.height, true);
  const started = read > 0;
  const done = read >= of;
  /** Its own painted lines and ornaments, picked out (…-gilt.png masks). */
  const giltMask = `url(/art/covers/sketch/spines/${art.sketch.replace("-flip", "")}-gilt.png)`;
  const spineEl = (
    <span
      data-sketch={art.sketch}
      data-plate={art.plate || undefined}
      style={{
        height: `${s.height}rem`,
        width: `${s.width}rem`,
        ...art.style,
      }}
      className={cn(
        "spine spine-written",
        `spine-tone-${i % 3}`,
        !started && "saturate-50 contrast-[.7] brightness-[1.12]",
      )}
    >
      <span
        className="spine-title"
        style={
          done
            ? {
                color: GILT,
                fontWeight: 600,
                textShadow:
                  "0 1px 0 rgb(0 0 0 / .7), 0 0 6px rgb(233 200 106 / .35)",
              }
            : undefined
        }
      >
        <span style={done ? { position: "relative" } : undefined}>
          {s.name}
          {done && (
            /* a rule under the name, a small diamond at its centre, set in
                 like the bands */
            <span
              aria-hidden
              style={{
                position: "absolute",
                top: 1,
                bottom: 1,
                left: -4,
                width: 1,
                /* broken around the diamond */
                background:
                  "linear-gradient(rgb(185 138 44 / .75) calc(50% - 5px), transparent calc(50% - 5px) calc(50% + 5px), rgb(185 138 44 / .75) calc(50% + 5px))",
              }}
            >
              <span
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  width: 3.5,
                  height: 3.5,
                  background: "#c99a3c",
                  opacity: 0.9,
                  transform: "translate(-50%, -50%) rotate(45deg)",
                  boxShadow: "-0.5px -0.5px 0 rgb(0 0 0 / .5)",
                }}
              />
            </span>
          )}
        </span>
      </span>
      {done && (
        <span
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 1,
            background:
              "linear-gradient(170deg, #e9cf86, #b98a2c 40%, #d9b763 60%, #8a6420)",
            opacity: 0.72,
            maskImage: giltMask,
            maskSize: "100% 100%",
            WebkitMaskImage: giltMask,
            WebkitMaskSize: "100% 100%",
            scale: art.sketch.endsWith("-flip") ? "-1 1" : undefined,
            /* pressed in: a shade along the top edge, no glow */
            filter: "drop-shadow(0 -0.5px 0 rgb(0 0 0 / .55))",
          }}
        />
      )}
    </span>
  );
  return (
    <span className="relative block">
      {pop ? <Poppable info={pop}>{spineEl}</Poppable> : spineEl}
      {started && read < of && (
        /* the ribbon laid down the spine's edge, ending at the reader's place */
        <span
          aria-hidden
          className="absolute top-0 right-[3px] block w-[5px] bg-[#a8322a] shadow-[-1px_0_1px_rgb(0_0_0/.35)]"
          style={{
            zIndex: 3,
            height: `${Math.max(12, (read / of) * 100)}%`,
            clipPath:
              "polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 4px), 0 100%)",
          }}
        />
      )}
    </span>
  );
}

/** The Torah on the shelf; a finished book is gilt (its own lines, ornament and name in gold). */
function BookShelf({
  spines,
  stage,
  pop,
}: {
  spines: MockSpine[];
  /** 0 early, 1 a set finished, 2 three quarters, 3 everything. */
  stage: Stage;
  /** Each spine's progress card, when pressed. */
  pop?: (osis: string) => PopInfo | undefined;
}) {
  return (
    <span className="relative block origin-top scale-[0.72]">
      <ul className="flex items-end gap-0.5 border-b-[6px] border-rule-strong px-1">
        {spines.map((s, i) => (
          <li key={s.osis}>
            <ShelfSpine
              s={s}
              i={i}
              read={READ[stage][s.osis] ?? 0}
              of={s.osis === "Gen" && stage === 1 ? 50 : 99}
              pop={pop?.(s.osis)}
            />
          </li>
        ))}
      </ul>
    </span>
  );
}

/**
 * What each finished book has won in the mock (Rob, 2026-12-12), so the
 * fans show every metal: a deck wears its book's, once every card is in.
 */
const WON: Record<string, BookWon> = {
  Gen: "gold",
  Exod: "silver",
  Lev: "stamp",
  Num: "bronze",
  Deut: "stamp",
  Ruth: "bronze",
};

/**
 * A full deck's mark (Rob, 2026-12-12): an Explorer may skip an idea's
 * questions and still take its card, an Explorer card. Every card answered
 * makes the deck gold; even one Explorer card in it leaves the open diamond.
 */
const DECK_WON: Record<string, BookWon> = {
  genesis: "gold",
  exodus: "stamp",
  ruth: "gold",
};

/** The books on the fan, the latest on top, at each stage. */
const BOOK_FAN: Record<Stage, string[]> = {
  0: ["Gen", "Exod", "Lev"],
  1: ["Exod", "Gen", "Lev"],
  2: ["Deut", "Num", "Lev"],
  3: ["Deut", "Num", "Lev"],
};

/** Every book's cover, in whichever state the switch picks. */
function CoverSheet({ books }: { books: MockSpine[] }) {
  const states: Array<[string, number]> = [
    ["Not begun", 0],
    ["Being read", 12],
    ["Finished", 99],
  ];
  const [read, setRead] = useState(12);
  return (
    <div className={cn(CARD, "px-4 py-5 sm:px-6")}>
      <div
        role="group"
        aria-label="Show the covers as"
        className="flex flex-wrap gap-2 font-ui text-sm"
      >
        {states.map(([label, n]) => (
          <button
            key={label}
            type="button"
            aria-pressed={read === n}
            onClick={() => setRead(n)}
            className={cn(
              "rounded-full border px-3 py-1",
              read === n
                ? "border-ink bg-ink text-surface"
                : "border-rule text-ink-muted hover:text-ink",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <ul className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-x-3 gap-y-6">
        {books.map((s) => (
          <li key={s.osis} className="flex justify-center">
            <BookCover s={s} read={read} of={40} width={96} />
          </li>
        ))}
      </ul>
    </div>
  );
}

type Stage = 0 | 1 | 2 | 3;

/** Chapters read of each Torah book at each stage (99: all of it). */
const READ: Record<Stage, Record<string, number>> = {
  0: { Gen: 4 },
  1: { Gen: 50, Exod: 12 },
  2: { Gen: 99, Exod: 99, Lev: 99, Num: 99, Deut: 20 },
  3: { Gen: 99, Exod: 99, Lev: 99, Num: 99, Deut: 99 },
};

/** How many of n at a stage: three quarters, or all. */
const part = (n: number, stage: Stage) =>
  stage === 3 ? n : Math.round(n * 0.75);

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export type Longest = {
  book: string;
  chapters: number;
  deck: string;
  cards: number;
  path: string;
  stamps: number;
};

export type Totals = {
  cards: number;
  decks: number;
  books: number;
  chapters: number;
  passports: number;
  stamps: number;
};

function Section({
  letter,
  title,
  note,
  children,
}: {
  letter: string;
  title: string;
  note: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-14">
      <h2 className="font-ui text-lg font-medium">
        {letter}. {title}
      </h2>
      <p className="mt-1 max-w-2xl font-ui text-sm text-ink-muted">{note}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function RethinkMock({
  faces,
  backs,
  deck,
  spines,
  allBooks,
  totals,
  popBooks,
  popPaths,
}: {
  popBooks: Record<string, PopBook>;
  popPaths: Record<string, PopPath>;
  spines: MockSpine[];
  /** All 66, for the sheet of covers. */
  allBooks: MockSpine[];
  totals: Totals;
  longest: Longest;
  faces: CardFaceDisplay[];
  backs: CardBackView[];
  /** Every card in the first deck, for its celebration. */
  deck: CardFaceDisplay[];
}) {
  const [xp, setXp] = useState(MOCK_XP);
  /** The Exodus passport with every step stamped, for its celebration. */
  const exodusArcs =
    passportArcs(
      "the-exodus",
      (popPaths["the-exodus"]?.stops ?? []).map((x) => ({
        id: x.id,
        complete: true,
      })),
    ) ?? [];
  const level = levelFor(xp);
  const [picked, setPicked] = useState("placeholder-egyptian");
  /** The avatar button while the portrait picker is open. */
  const [picking, setPicking] = useState<HTMLElement | null>(null);
  const pickId = useId();
  const closePicker = useCallback(() => setPicking(null), []);
  const [leveled, setLeveled] = useState<number | null>(null);
  const [stage, setStage] = useState<Stage>(0);
  /** How far each thing on the row is at this stage, for its popover. */
  const chaptersOf = (osis: string) => {
    const b = popBooks[osis];
    if (!b) return 0;
    const v = READ[stage][osis] ?? (stage >= 2 ? 99 : 0);
    const of = osis === "Gen" && stage === 1 ? 50 : 99;
    return v >= of ? b.chapters : Math.min(v, b.chapters);
  };
  const cardsOf = (key: string) => {
    const b = popBooks[key];
    if (!b) return 0;
    if (stage === 0) return b.osis === "Gen" ? 3 : 0;
    const share = chaptersOf(b.osis) / b.chapters;
    return share >= 1 ? b.ideas.length : Math.round(share * b.ideas.length);
  };
  const spinePop = (osis: string) => {
    const b = popBooks[osis];
    return b && bookPop(b, chaptersOf(osis), cardsOf(osis), "Book");
  };
  const deckPop = (id: string) => {
    const b = popBooks[id];
    return b && bookPop(b, chaptersOf(b.osis), cardsOf(id), "Deck");
  };
  const STAMPS: Record<Stage, Record<string, number>> = {
    0: { christmas: 4 },
    1: { christmas: 99, "the-exodus": 5 },
    2: { christmas: 99, "the-exodus": 99, "whole-story": 0.6 },
    3: { christmas: 99, "the-exodus": 99, "whole-story": 99 },
  };
  const passPop = (id: string) => {
    const p = popPaths[id];
    if (!p) return undefined;
    const v = STAMPS[stage][id] ?? 0;
    const n =
      v < 1 ? Math.round(v * p.stops.length) : Math.min(v, p.stops.length);
    return pathPop(p, n);
  };
  /** Wraps a thing on the row in its popover, when there is one. */
  const pop = (info: PopInfo | undefined, el: ReactNode, key: string) =>
    info ? (
      <Poppable key={key} info={info} lift>
        {el}
      </Poppable>
    ) : (
      el
    );
  const of = (n: number, total: number, noun: string) =>
    `${n} of ${total} ${noun}`;
  /** What's on top of each fan, at this stage. */
  const topDeck = ["genesis", "exodus", "ruth", "ruth"][stage];
  const topBook = ["Gen", "Exod", "Deut", "Deut"][stage];
  const topPath = ["christmas", "the-exodus", "whole-story", "whole-story"][
    stage
  ];
  const deckDone = cardsOf(topDeck) >= (popBooks[topDeck]?.ideas.length ?? 1);
  const deckNow: [string, string, string] = [
    deckDone ? "Finished" : "Collecting",
    popBooks[topDeck]?.name ?? "",
    of(cardsOf(topDeck), popBooks[topDeck]?.ideas.length ?? 0, "cards"),
  ];
  const bookDone = chaptersOf(topBook) >= (popBooks[topBook]?.chapters ?? 1);
  const bookNow: [string, string, string] = [
    bookDone ? "Finished" : "Reading",
    popBooks[topBook]?.name ?? "",
    of(chaptersOf(topBook), popBooks[topBook]?.chapters ?? 0, "chapters"),
  ];
  const pathStops = popPaths[topPath]?.stops.length ?? 0;
  const pathV = STAMPS[stage][topPath] ?? 0;
  const pathNow: [string, string, string] = [
    pathV >= 1 ? "Finished" : "Walking",
    popPaths[topPath]?.title ?? "",
    of(
      pathV < 1 ? Math.round(pathV * pathStops) : Math.min(pathV, pathStops),
      pathStops,
      "stamps",
    ),
  ];

  const L = LEVELS[level - 1];
  const next = LEVELS[level];
  const toNext = next ? XP_AT[level] - xp : 0;
  const along = next
    ? ((xp - XP_AT[level - 1]) / (XP_AT[level] - XP_AT[level - 1])) * 100
    : 100;

  const levelUp = () => {
    if (!next) return;
    setXp(XP_AT[level]);
    setLeveled(level + 1);
  };

  /* the first card answered (Scholar), the second taken as an Explorer card, the third not yet */
  const cardFan = faces.map((f, i) => (
    <span
      key={f.idea}
      inert
      className={cn(
        "relative block overflow-hidden rounded-md shadow-raised [&_.animate-bounce]:hidden",
        i === 2 && "grayscale-[.6] contrast-[.55] brightness-[1.2]",
      )}
    >
      <FixedFace
        face={f}
        width={112}
        scene={false}
        className="rounded-md border-0 shadow-none"
      />
      {i < 2 && <CardMark scholar={i === 0} />}
    </span>
  ));

  return (
    <>
      <header className="pt-10">
        <p className="font-ui text-xs tracking-[0.2em] text-ink-muted uppercase">
          Design mock · draft
        </p>
        <h1 className="mt-2 type-headline-l">My Journey, rethought</h1>
        <p className="mt-2 max-w-2xl font-ui text-ink-muted">
          The road page goes; levels stay, and each one unlocks two or three
          portraits to choose from, named people only from level 10 on, and
          never Jesus or God. The row becomes three collections: cards, chapters
          (books once a whole book is read) and passports. Awards are for using
          Myrtle: listening, watching, answering, looking things up.
        </p>
      </header>

      <Section
        letter="A"
        title="The top of the hub"
        note="Your chosen portrait in place of the station's. Tap it to change it. The level keeps its place name, and the line under it says what the next level brings, not where the road goes."
      >
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
          <button
            type="button"
            onClick={(e) => {
              const el = e.currentTarget;
              setPicking((a) => (a ? null : el));
            }}
            aria-label="Choose your portrait"
            aria-expanded={picking !== null}
            aria-controls={picking ? pickId : undefined}
            className="group relative flex size-24 shrink-0 rounded-full ring-2 ring-ink ring-offset-4 ring-offset-page"
          >
            <Portrait id={picked} size={96} variant="medallion" alt="" />
            <span className="absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-full border border-rule-strong bg-surface-raised text-ink shadow-raised transition-transform group-hover:scale-110">
              <Pencil className="size-3.5" aria-hidden />
            </span>
          </button>
          <div className="min-w-0 flex-1">
            <p className="type-headline-l">My Journey</p>
            <p className="mt-1 font-ui text-ink-muted">
              {L.title} · Level {level}, {L.place} · {xp} XP
            </p>
            {next && (
              <div className="mx-auto mt-3 max-w-sm font-ui sm:mx-0">
                <p className="text-sm">
                  {toNext} XP to level {level + 1},{" "}
                  <strong>{next.place}</strong>: {next.portraits.length} new
                  portraits
                </p>
                <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-rule">
                  <span
                    className="block h-full rounded-full bg-gilt transition-[width] duration-500"
                    style={{ width: `${along}%` }}
                  />
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={levelUp}
            disabled={!next}
            className="rounded-pill border border-rule-strong px-4 py-2 font-ui text-sm hover:bg-ink/5 disabled:opacity-40"
          >
            Try a level-up
          </button>
        </div>

        {leveled && (
          <div
            role="status"
            className={cn(
              CARD,
              "mt-6 flex flex-col items-center gap-4 px-6 py-6 text-center",
            )}
          >
            <p className="font-ui text-xs tracking-[0.2em] text-gilt uppercase">
              Level {leveled}
            </p>
            <p className="type-headline-m">{LEVELS[leveled - 1].place}</p>
            <p className="font-ui text-sm text-ink-muted">
              New portraits to choose from
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {LEVELS[leveled - 1].portraits.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setPicked(id);
                    setLeveled(null);
                  }}
                  aria-label="Use this portrait"
                  className="rounded-full transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <Portrait id={id} size={72} variant="medallion" alt="" />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setLeveled(null)}
              className="font-ui text-sm text-ink-muted underline underline-offset-4"
            >
              Keep my portrait
            </button>
          </div>
        )}

        {picking && (
          <Popover
            id={pickId}
            anchor={picking}
            onClose={closePicker}
            label="Your portrait"
            side="below"
            className="flex max-h-[min(22rem,calc(100dvh-1rem))] w-[min(25rem,calc(100vw-1rem))] flex-col"
          >
            <div className="flex shrink-0 items-baseline justify-between gap-3 border-b border-rule px-4 pt-3.5 pb-2.5">
              <p className="font-ui text-sm font-medium">Your portrait</p>
              <button
                type="button"
                onClick={() => {
                  picking.focus();
                  closePicker();
                }}
                className="font-ui text-sm text-ink-muted underline underline-offset-4"
              >
                Done
              </button>
            </div>
            {/* the levels reached, then the next one locked; the rest summed up */}
            <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pt-3 pb-4">
              <ol className="flex flex-wrap gap-x-5 gap-y-3">
                {LEVELS.slice(0, level + 1).map((lv, i) => {
                  const open = i < level;
                  return (
                    <li key={i}>
                      <p
                        className={cn(
                          "flex items-center gap-1 font-ui text-[0.6875rem] tracking-[0.08em] uppercase",
                          open ? "text-ink-muted" : "text-ink-muted/70",
                        )}
                      >
                        {!open && <Lock className="size-2.5" aria-hidden />}
                        {i + 1} · {lv.place}
                      </p>
                      <div className="mt-1.5 flex gap-2">
                        {lv.portraits.map((id) => (
                          <button
                            key={id}
                            type="button"
                            disabled={!open}
                            onClick={() => setPicked(id)}
                            aria-label={open ? "Use this portrait" : "Locked"}
                            aria-pressed={picked === id}
                            className={cn(
                              "grid size-11 shrink-0 place-items-center overflow-hidden rounded-full transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink [&>*]:block",
                              open && "hover:scale-105",
                              picked === id &&
                                "ring-2 ring-gilt ring-offset-2 ring-offset-surface-raised",
                            )}
                          >
                            <Portrait
                              id={id}
                              size={44}
                              variant="medallion"
                              locked={!open}
                              alt=""
                            />
                          </button>
                        ))}
                      </div>
                    </li>
                  );
                })}
              </ol>
              {level + 1 < LEVELS.length && (
                <p className="mt-3 font-ui text-xs text-ink-muted">
                  {LEVELS.length - level - 1} more levels after that, each with
                  new people from its part of the story.
                </p>
              )}
            </div>
          </Popover>
        )}
      </Section>

      <Section
        letter="B"
        title="The row: cards or decks, chapters or books, stamps or passports"
        note="Each column counts the small things until the reader finishes a whole set, then counts the sets, with the small count as a line beneath: cards until a book's deck is complete, then decks; chapters until a book is read, then books; stamps until a passport is full, then passports. Each column turns over on its own."
      >
        <div className="mb-4 flex flex-wrap gap-2 font-ui text-sm">
          {(
            [
              [0, "Early on"],
              [1, "A set of each finished"],
              [2, "Three quarters of everything"],
              [3, "Everything finished"],
            ] as const
          ).map(([v, label]) => (
            <button
              key={label}
              type="button"
              onClick={() => setStage(v)}
              aria-pressed={stage === v}
              className={cn(
                "rounded-pill border px-3 py-1.5",
                stage === v
                  ? "border-ink bg-ink text-on-ink"
                  : "border-rule-strong hover:bg-ink/5",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className={cn(CARD, "overflow-hidden px-2 pt-6 pb-6 sm:px-6")}>
          <ul className="grid grid-cols-3 gap-2">
            {stage === 0 ? (
              <Glance
                items={cardFan.map((c, i) =>
                  pop(deckPop("genesis"), c, `f${i}`),
                )}
                value={3}
                label="Cards collected"
                now={deckNow}
              />
            ) : (
              <Glance
                items={(stage === 1
                  ? ["exodus", "genesis", "ruth"]
                  : ["ruth", "exodus", "genesis"]
                ).map((id) => {
                  const b = backs.find((x) => x.book === id)!;
                  const has = cardsOf(id);
                  const all = popBooks[id]?.ideas.length ?? 0;
                  return pop(
                    deckPop(b.book),
                    <DeckCard
                      key={b.book}
                      back={b}
                      has={has}
                      all={all}
                      won={DECK_WON[id]}
                    />,
                    b.book,
                  );
                })}
                value={stage === 1 ? 1 : part(totals.decks, stage)}
                label={plural(
                  stage === 1 ? 1 : part(totals.decks, stage),
                  "Deck complete",
                  "Decks complete",
                )}
                sub={
                  stage === 1
                    ? "Genesis · 64 cards in all"
                    : `${part(totals.cards, stage).toLocaleString()} of ${totals.cards.toLocaleString()} cards`
                }
                now={stage === 3 ? undefined : deckNow}
              />
            )}
            {stage === 0 ? (
              <Glance
                items={BOOK_FAN[stage].map((osis, i) => {
                  const s = spines.find((x) => x.osis === osis)!;
                  const b = popBooks[osis];
                  return pop(
                    spinePop(osis),
                    <BookCover
                      key={osis}
                      s={s}
                      read={chaptersOf(osis)}
                      of={b?.chapters ?? 1}
                      ribbon={i === 0}
                      won={WON[osis]}
                    />,
                    osis,
                  );
                })}
                value={4}
                label="Chapters read"
                now={bookNow}
              />
            ) : (
              <Glance
                items={BOOK_FAN[stage].map((osis, i) => {
                  const s = spines.find((x) => x.osis === osis)!;
                  const b = popBooks[osis];
                  return pop(
                    spinePop(osis),
                    <BookCover
                      key={osis}
                      s={s}
                      read={chaptersOf(osis)}
                      of={b?.chapters ?? 1}
                      ribbon={i === 0}
                      won={WON[osis]}
                    />,
                    osis,
                  );
                })}
                value={stage === 1 ? 1 : part(totals.books, stage)}
                label={plural(
                  stage === 1 ? 1 : part(totals.books, stage),
                  "Book read",
                  "Books read",
                )}
                sub={
                  stage === 1
                    ? "Genesis · 62 chapters in all"
                    : `${part(totals.chapters, stage).toLocaleString()} of ${totals.chapters.toLocaleString()} chapters`
                }
                now={stage === 3 ? undefined : bookNow}
              />
            )}
            {stage === 0 ? (
              <Glance
                items={[
                  pop(
                    passPop("christmas"),
                    <PassportCard
                      key="c"
                      id="christmas"
                      title="The Christmas Story"
                      share={4 / 13}
                    />,
                    "c",
                  ),
                  pop(
                    passPop("the-exodus"),
                    <PassportCard
                      key="x"
                      id="the-exodus"
                      title="The Exodus"
                      share={0}
                    />,
                    "x",
                  ),
                  pop(
                    passPop("whole-story"),
                    <PassportCard
                      key="w"
                      id="whole-story"
                      title="The Whole Story"
                      share={0}
                    />,
                    "w",
                  ),
                ]}
                value={4}
                label="Passport stamps"
                now={pathNow}
              />
            ) : (
              <Glance
                items={[
                  pop(
                    passPop("christmas"),
                    <PassportCard
                      key="c"
                      id="christmas"
                      title="The Christmas Story"
                      share={1}
                      won="gold"
                    />,
                    "c",
                  ),
                  pop(
                    passPop("the-exodus"),
                    <PassportCard
                      key="x"
                      id="the-exodus"
                      title="The Exodus"
                      share={stage === 1 ? 5 / 19 : 1}
                      won="silver"
                    />,
                    "x",
                  ),
                  pop(
                    passPop("whole-story"),
                    <PassportCard
                      key="w"
                      id="whole-story"
                      title="The Whole Story"
                      share={stage === 1 ? 0 : stage === 2 ? 0.6 : 1}
                      won={stage === 3 ? "bronze" : "stamp"}
                    />,
                    "w",
                  ),
                ]
                  /* the one being walked, or the last finished, on top */
                  .map((el, k, all) =>
                    stage === 1 ? [all[1], all[0], all[2]][k] : all[2 - k],
                  )}
                value={stage === 1 ? 1 : part(totals.passports, stage)}
                label={plural(
                  stage === 1 ? 1 : part(totals.passports, stage),
                  "Passport complete",
                  "Passports complete",
                )}
                sub={
                  stage === 1
                    ? "The Christmas Story · 18 stamps in all"
                    : `${part(totals.stamps, stage).toLocaleString()} of ${totals.stamps.toLocaleString()} stamps`
                }
                now={stage === 3 ? undefined : pathNow}
              />
            )}
          </ul>
        </div>
        <div className="mt-6 flex flex-col items-center gap-2">
          <span className="block h-[10rem] overflow-hidden pt-1">
            <BookShelf spines={spines} stage={3} />
          </span>
          <p className="font-ui text-xs text-ink-muted">
            Every binding gilt: each keeps its own lines and ornament, picked
            out in gold.
          </p>
        </div>
      </Section>

      <Section
        letter="B2"
        title="Book covers"
        note="Each book gets a front cover for the row's fan, the latest on top, as the decks and passports. Inspired by the passports, not the same: a hardback with a hinge, its name in foil with small words for the kind of book ('the book of', 'the prophet', 'a letter to the', 'the gospel of'), a framing for each kind (Law a double rule, History corner diamonds, Wisdom an arch, Prophets bands, Gospels and Acts a cut-corner panel, Letters a stitched edge, Revelation rays), and the book's era mark from its deck set well inside the framing, in the leather of its spine on the shelf. All 66 are below; the switch shows them not begun, being read or finished. Being read, its ribbon hangs out below; finished, the page edges and foil turn gilt; not begun, it's dim."
      >
        <CoverSheet books={allBooks} />
      </Section>
      <Section
        letter="C"
        title="Awards: for using Myrtle"
        note="Awards for the things a reader does, not what they've finished: books, paths and cards already show that. Each kind has four steps, each stamp finer than the last (see E), and wrong answers count too. Kinds marked 'new' need a counter Myrtle doesn't keep yet. The 66 book awards, 77 book-stretch awards and 4 studied-book awards move to the books, and the 3 path awards to the passports."
      >
        <div className={cn(CARD, "px-5 py-5 sm:px-6")}>
          <div className="flex items-baseline justify-between">
            <p className="font-ui text-lg font-medium">Awards</p>
            <p className="font-ui text-sm text-ink-muted">
              {AWARD_GOT} of {AWARD_TOTAL}
            </p>
          </div>
          <ul className="mt-2 divide-y divide-rule">
            {AWARDS.map((g) => (
              <li
                key={g.group}
                className="grid gap-3 py-4 sm:grid-cols-[13rem_1fr] sm:items-center"
              >
                <div>
                  <p className="flex items-center gap-2 font-ui text-sm font-medium">
                    {g.group}
                    {g.untracked && (
                      <span className="rounded-pill border border-rule-strong px-1.5 py-px text-[10px] font-normal tracking-wide text-ink-muted uppercase">
                        new
                      </span>
                    )}
                  </p>
                  <p className="font-ui text-xs text-ink-muted">{g.blurb}</p>
                </div>
                <ul className="grid grid-cols-4 gap-2">
                  {g.items.map((a, i) => (
                    <li
                      key={a.id}
                      className={cn(
                        "flex flex-col items-center gap-1.5 text-center",
                        !a.got && "text-ink-muted",
                      )}
                    >
                      <AwardBadge
                        icon={g.icon}
                        tier={(i + 1) as BadgeTier}
                        got={a.got}
                        hue={g.hue}
                        size={60}
                      />
                      <span className="font-reading text-xs leading-tight text-balance sm:text-sm">
                        {a.title}
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section
        letter="E"
        title="The award stamp, in four steps"
        note="Each step is a finer way of marking a page: pressed in ink, embossed into the paper, struck in gold foil with laurel, then illuminated in the award's own colour with gold rays. Not yet earned: the shape's outline, dashed."
      >
        <div className={cn(CARD, "px-5 py-6 sm:px-8")}>
          <ul className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            {([1, 2, 3, 4] as const).map((tier) => (
              <li
                key={tier}
                className="flex flex-col items-center gap-3 text-center"
              >
                <AwardBadge icon={Headphones} tier={tier} size={112} />
                <span>
                  <span className="block font-ui text-xs tracking-[0.16em] text-ink-muted uppercase">
                    Step {tier}
                  </span>
                  <span className="block font-reading text-lg">
                    {TIER_NAMES[tier]}
                  </span>
                </span>
                <AwardBadge
                  icon={Headphones}
                  tier={tier}
                  got={false}
                  size={56}
                />
              </li>
            ))}
          </ul>
          <p className="mt-8 font-ui text-sm font-medium">
            Step 4 in each award&apos;s own colour
          </p>
          <ul className="mt-3 flex flex-wrap gap-4">
            {AWARDS.map((g) => (
              <li
                key={g.group}
                className="flex w-20 flex-col items-center gap-1 text-center"
              >
                <AwardBadge icon={g.icon} tier={4} hue={g.hue} size={64} />
                <span className="font-ui text-[11px] leading-tight text-ink-muted">
                  {g.group}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section
        letter="D"
        title="The levels"
        note="Seventeen, named for the road's places. Steadier XP than the stations' (they went 40, 60, 80, then up to 600 between the last two); here each gap is 15 XP more than the one before. A reader at 229 XP is still level 4."
      >
        <ol className="grid grid-cols-2 gap-x-6 gap-y-1 font-ui text-sm sm:grid-cols-3">
          {LEVELS.map((lv, i) => (
            <li
              key={i}
              className={cn(
                "flex justify-between gap-3 border-b border-rule py-1.5",
                i + 1 === level && "font-medium",
              )}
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
        <p className="mt-2 font-ui text-xs text-ink-muted">
          The second number is how many portraits each level brings.
        </p>
      </Section>

      <Section
        letter="F"
        title="Celebrations"
        note="As the book's. A walked path's passport lifts off the shelf and opens at its last page, the path's own stamp is pressed in, and in Scholar mode the seal of the path test is set beside it; then it closes and the mark is drawn on the cover. A finished deck lifts and opens into a hand, each card turns face up in turn, and the hand turns back over and gathers, and the mark is drawn: gold when every card's questions were answered, the open diamond with even one Explorer card in it."
      >
        <ul className="flex flex-wrap items-end gap-x-8 gap-y-10">
          {PASSPORT_PLAYS.map((p, i) => (
            <PassportPlay
              key={p.to}
              {...p}
              tilt={[-1.4, 1.2, -0.6, 1.8][i]}
              arcs={exodusArcs}
            />
          ))}
          {DECK_PLAYS.map((d, i) => (
            <DeckPlay
              key={d.label}
              label={d.label}
              caption={d.caption}
              back={backs[0]}
              cards={deck.map((face, k) => ({
                face,
                explorer: d.explorer.includes(k),
              }))}
              tilt={[1.6, -1.2][i]}
            />
          ))}
        </ul>
      </Section>
    </>
  );
}

const PASSPORT_PLAYS: {
  to: BookWon;
  label: string;
  caption: { title: string; line: string };
}[] = [
  {
    to: "stamp",
    label: "Explorer",
    caption: {
      title: "The Exodus, walked",
      line: "Every step stamped. Its stamp is in the passport.",
    },
  },
  {
    to: "bronze",
    label: "Scholar, bronze",
    caption: {
      title: "The Exodus, walked",
      line: "Every step stamped, and the path test sealed in bronze.",
    },
  },
  {
    to: "silver",
    label: "Scholar, silver",
    caption: {
      title: "The Exodus, walked",
      line: "Every step stamped, and the path test sealed in silver.",
    },
  },
  {
    to: "gold",
    label: "Scholar, gold",
    caption: {
      title: "The Exodus, walked",
      line: "Every step stamped, and the path test sealed in gold.",
    },
  },
];

const DECK_PLAYS = [
  {
    label: "Deck, with Explorer cards",
    explorer: [1, 4],
    caption: {
      title: "Every Genesis card",
      line: "The deck is yours. Answer the open-diamond cards to make it gold.",
    },
  },
  {
    label: "Deck, all answered",
    explorer: [],
    caption: {
      title: "Every Genesis card",
      line: "Every card answered. The deck is gold.",
    },
  },
];

/** A passport on the shelf, with a button to play its celebration. */
function PassportPlay({
  to,
  label,
  caption,
  tilt,
  arcs,
}: (typeof PASSPORT_PLAYS)[number] & { tilt: number; arcs: Arc[] }) {
  const spot = useRef<HTMLDivElement>(null);
  const [won, setWon] = useState(false);
  const [origin, setOrigin] = useState<HTMLElement | null>(null);
  return (
    <li className="flex w-[130px] flex-col items-center text-center">
      <div
        ref={spot}
        style={{
          transform: `rotate(${tilt}deg)`,
          visibility: origin ? "hidden" : "visible",
        }}
      >
        <PassportCard
          id="the-exodus"
          title="The Exodus"
          share={1}
          won={won ? to : undefined}
        />
      </div>
      <button
        type="button"
        onClick={() => {
          setWon(false);
          setOrigin(spot.current);
        }}
        className="mt-4 rounded-full border border-ink/20 px-4 py-1.5 font-ui text-sm hover:bg-ink/5"
      >
        {label}
      </button>
      {origin && (
        <PassportCelebration
          id="the-exodus"
          title="The Exodus"
          arcs={arcs}
          to={to}
          caption={caption}
          origin={origin}
          tilt={tilt}
          onClose={() => {
            setOrigin(null);
            setWon(true);
          }}
        />
      )}
    </li>
  );
}

/** A finished deck, with a button to play its celebration. */
function DeckPlay({
  label,
  caption,
  back,
  cards,
  tilt,
}: {
  label: string;
  caption: { title: string; line: string };
  back: CardBackView;
  cards: { face: CardFaceDisplay; explorer?: boolean }[];
  tilt: number;
}) {
  const spot = useRef<HTMLDivElement>(null);
  const [won, setWon] = useState(false);
  const [origin, setOrigin] = useState<HTMLElement | null>(null);
  return (
    <li className="flex w-[150px] flex-col items-center text-center">
      <div
        ref={spot}
        style={{
          transform: `rotate(${tilt}deg)`,
          visibility: origin ? "hidden" : "visible",
        }}
      >
        <DeckCard
          back={back}
          has={cards.length}
          all={cards.length}
          won={
            won ? (cards.some((c) => c.explorer) ? "stamp" : "gold") : undefined
          }
        />
      </div>
      <button
        type="button"
        onClick={() => {
          setWon(false);
          setOrigin(spot.current);
        }}
        className="mt-4 rounded-full border border-ink/20 px-4 py-1.5 font-ui text-sm hover:bg-ink/5"
      >
        {label}
      </button>
      {origin && (
        <DeckCelebration
          back={back}
          cards={cards}
          caption={caption}
          origin={origin}
          tilt={tilt}
          onClose={() => {
            setOrigin(null);
            setWon(true);
          }}
        />
      )}
    </li>
  );
}
