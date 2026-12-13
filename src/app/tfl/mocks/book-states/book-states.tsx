"use client";

import { useRef, useState } from "react";
import { BookAward, type SealTier } from "@/components/myrtle/book-stamp";
import { BookCelebration } from "@/components/progress/book-celebration";
import type { BookWon } from "@/components/progress/journey-row";
import {
  OpeningBook,
  type BookPart,
  type ChapterLine,
} from "@/components/progress/book-open";
import { TIER_LABEL } from "@/lib/progress/chapters";
import { canonGenre } from "@/lib/content/read";

const RUTH = { osis: "Ruth", name: "Ruth", era: "conquest-judges" as const };
const PARTS: BookPart[] = [
  { title: "Where you go, I will go", from: 1, to: 2 },
  { title: "The redeemer", from: 3, to: 4 },
];

type State = {
  label: string;
  /** Chapters read, from the first. */
  read: number;
  /** Chapters whose quiz is answered all right. */
  quizzed: number;
  earned: boolean;
  tier?: SealTier;
  /** What the book holds out to earn, before it is won. */
  scholar?: boolean;
  /** Explorer plus: read and reflected on (Rob, 2026-12-13). */
  reflected?: boolean;
};

export const STATES: State[] = [
  { label: "Unread", read: 0, quizzed: 0, earned: false },
  { label: "In progress", read: 2, quizzed: 1, earned: false },
  { label: "Stamped (Explorer award)", read: 4, quizzed: 0, earned: true },
  {
    label: "Explorer plus (read and reflected)",
    read: 4,
    quizzed: 0,
    earned: true,
    reflected: true,
  },
  {
    label: "Bronze seal",
    read: 4,
    quizzed: 4,
    earned: true,
    tier: "bronze",
    scholar: true,
  },
  {
    label: "Silver seal",
    read: 4,
    quizzed: 4,
    earned: true,
    tier: "silver",
    scholar: true,
  },
  {
    label: "Gold seal",
    read: 4,
    quizzed: 4,
    earned: true,
    tier: "gold",
    scholar: true,
  },
];

const LONG = [
  "Ruth",
  "Genesis",
  "Deuteronomy",
  "Lamentations",
  "Ecclesiastes",
  "Song of Songs",
  "1 Thessalonians",
  "2 Thessalonians",
];

export function Book({ st, i }: { st: State; i: number }) {
  const chapters: ChapterLine[] = [1, 2, 3, 4].map((n) => ({
    chapter: n,
    read: n <= st.read,
    quiz: [0, 1, 2].map(() => (n <= st.quizzed ? true : null)),
    passed: n <= st.quizzed,
  }));
  const next = st.read >= 4 ? 1 : st.read + 1;
  const stamp = (size: number) => (
    <BookAward
      book="Ruth"
      earned={st.earned}
      tier={st.tier}
      tested={!!st.scholar}
      size={size}
    />
  );
  return (
    <li className="flex w-[150px] flex-col items-center text-center">
      <OpeningBook
        s={{ ...RUTH, genre: canonGenre(RUTH.osis) }}
        read={st.read}
        of={4}
        title="Loyal love"
        chapters={chapters}
        parts={PARTS}
        award={stamp(90)}
        won={st.earned ? (st.tier ?? "stamp") : undefined}
        reflected={st.reflected}
        tilt={[-1.8, 1.2, -0.6, 0.9, 2.4, -2.4, 0.6][i]}
        next={next}
        width={120}
      />
      <p className="mt-3 font-reading text-sm leading-tight">Ruth</p>
      <p className="mt-0.5 font-ui text-xs text-ink-muted tabular-nums">
        {st.earned
          ? st.tier
            ? `${TIER_LABEL[st.tier]} seal`
            : st.reflected
              ? "Stamped, reflected"
              : "Stamped"
          : `${st.read} of 4`}
      </p>
      <p className="mt-2 font-ui text-xs font-medium">{st.label}</p>
    </li>
  );
}

export const STEPS: Array<{
  from: BookWon | null;
  to: BookWon;
  label: string;
  title: string;
  line: string;
}> = [
  {
    from: null,
    to: "stamp",
    label: "Read → Explorer",
    title: "Ruth, explored",
    line: "Every chapter read.",
  },
  {
    from: "stamp",
    to: "bronze",
    label: "Explorer → Bronze",
    title: "A bronze seal for Ruth",
    line: "You passed the book test.",
  },
  {
    from: "bronze",
    to: "silver",
    label: "Bronze → Silver",
    title: "A silver seal for Ruth",
    line: "A better score on the book test.",
  },
  {
    from: "silver",
    to: "gold",
    label: "Silver → Gold",
    title: "A gold seal for Ruth",
    line: "Every answer on the book test right.",
  },
];

const CHAPTERS_DONE: ChapterLine[] = [1, 2, 3, 4].map((n) => ({
  chapter: n,
  read: true,
  quiz: [true, true, true],
  passed: true,
}));

function award(won: BookWon | null, size: number) {
  const tier = won && won !== "stamp" ? won : undefined;
  return (
    <BookAward
      book="Ruth"
      earned={!!won}
      tier={tier}
      tested={!!tier}
      size={size}
    />
  );
}

/** A small book in its state before, lifted off the page for its celebration and set back in its new one. */
export function Celebrate({
  st,
  i,
}: {
  st: (typeof STEPS)[number];
  i: number;
}) {
  const spot = useRef<HTMLDivElement>(null);
  const [won, setWon] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [origin, setOrigin] = useState<HTMLElement | null>(null);
  const now = won ? st.to : st.from;
  const tilt = [-1.6, 1.4, -0.8, 2][i];
  const s = { ...RUTH, genre: canonGenre(RUTH.osis) };
  return (
    <li className="flex w-[150px] flex-col items-center text-center">
      <div ref={spot} style={{ visibility: playing ? "hidden" : "visible" }}>
        <OpeningBook
          s={s}
          read={4}
          of={4}
          title="Loyal love"
          chapters={CHAPTERS_DONE}
          parts={PARTS}
          award={award(now, 90)}
          won={now ?? undefined}
          tilt={tilt}
          next={1}
          width={120}
        />
      </div>
      <button
        type="button"
        onClick={() => {
          setWon(false);
          setOrigin(spot.current?.querySelector("button") ?? null);
          setPlaying(true);
        }}
        className="mt-4 rounded-full border border-ink/20 px-4 py-1.5 font-ui text-sm hover:bg-ink/5"
      >
        {st.label}
      </button>
      {playing && (
        <BookCelebration
          s={s}
          of={4}
          title="Loyal love"
          chapters={CHAPTERS_DONE}
          parts={PARTS}
          from={st.from}
          to={st.to}
          award={award}
          caption={{ title: st.title, line: st.line }}
          origin={origin}
          tilt={tilt}
          onClose={() => {
            setPlaying(false);
            setWon(true);
          }}
        />
      )}
    </li>
  );
}

export function BookStates() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="font-display text-3xl">
        A book on the shelf, state by state
      </h1>
      <p className="mt-3 max-w-2xl font-reading text-ink-muted">
        Ruth in each state. Read every chapter to stamp a book, in Explorer or
        Scholar; reflecting is optional, and an answer on the book of 20 words,
        or 75 across its answers, sets a small diamond inside the open one
        (Explorer plus). In Scholar the book test adds a wax seal on top:
        bronze, silver or gold by the score. The cover shows it in diamonds on
        the bar (an open one for the stamp, one solid for bronze, two for
        silver, three for gold), in pewter for the stamp and bronze, silver or
        gold for a seal; the stamp or seal itself is inside the front cover. Tap
        a cover to open it.
      </p>
      <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-12">
        {STATES.map((st, i) => (
          <Book key={st.label} st={st} i={i} />
        ))}
      </ul>
      <h2 className="mt-16 font-display text-2xl">Celebrations</h2>
      <p className="mt-2 max-w-2xl font-reading text-ink-muted">
        When a book is won it is lifted off the page and opens to the inside
        cover. The stamp or seal is pressed on, and it closes as the cover takes
        its new metal, the bar draws in and the diamonds are drawn. Close it and
        it is set back down, won. Hover the gold book above for its foil.
      </p>
      <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-10">
        {STEPS.map((st, i) => (
          <Celebrate key={st.label} st={st} i={i} />
        ))}
      </ul>
      <h2 className="mt-16 font-display text-2xl">Long names</h2>

      <p className="mt-2 max-w-2xl font-reading text-ink-muted">
        The Explorer stamp on the longest names, where the words run up the
        sides and meet the stem.
      </p>
      <ul className="mt-6 flex flex-wrap gap-8">
        {LONG.map((name) => (
          <li key={name} className="flex flex-col items-center gap-2">
            <BookAward book={name} earned size={170} tilt={0} />
          </li>
        ))}
      </ul>
    </main>
  );
}
