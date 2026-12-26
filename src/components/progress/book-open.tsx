"use client";

import type { ReactNode } from "react";
import { Check, Feather } from "lucide-react";
import { LiftBook } from "@/components/passport/passport-modal";
import {
  LeafNav,
  Leaves,
  Paper,
  useLeaves,
} from "@/components/passport/flip-passport";
import {
  BookCover,
  coverTitle,
  type BookWon,
  type CoverBook,
} from "./journey-row";
import { COVER_TONE, spineArt } from "@/lib/spine-sketch";
import { cn } from "@/lib/cn";
import { leafOf } from "@/lib/phone-lift";

/** One chapter on the book's pages: read or not, and its quiz's latest answers. */
export type ChapterLine = {
  chapter: number;
  read: boolean;
  /** One per question, latest answer: true right, false missed, null not yet. */
  quiz?: Array<boolean | null>;
  /** Every question right at once (the card rule), so the quiz is passed. */
  passed?: boolean;
  /** Its arc's reflection, or the book's, is written (chaptersReflected). */
  reflected?: boolean;
};

/** A part of the book (its arcs), set as a heading over its chapters. */
export type BookPart = { title: string; from: number; to: number };

/** The book's cover is the size of BookCover at this width; the pages a touch wider, as a binder's boards overhang. */
export const COVER_W = 257;
export const W = 260;
export const H = Math.round(COVER_W * 1.38) + 3;

/** How much of a page a heading or a chapter takes, and what fits on one. */
const ROOM = 12;
const PART_ROOM = 1.7;

const INK = "#5e5240";
const SOFT = "#8a7b5f";
const RIGHT = "#3f6b45";
const MISSED = "#a4553f";
const FELL = { fontFamily: "var(--font-im-fell), Georgia, serif" };

type Line =
  { kind: "part"; part: BookPart } | { kind: "chapter"; line: ChapterLine };

/** The chapters, with each part's heading before its first, cut into pages. */
function paginate(chapters: ChapterLine[], parts: BookPart[]) {
  const lines: Line[] = [];
  for (const c of chapters) {
    const part = parts.find((p) => p.from === c.chapter);
    if (part) lines.push({ kind: "part", part });
    lines.push({ kind: "chapter", line: c });
  }
  const pages: Line[][] = [];
  let page: Line[] = [];
  let used = 0;
  for (const [i, l] of lines.entries()) {
    const room = l.kind === "part" ? PART_ROOM : 1;
    // a heading never ends a page with nothing under it
    const need = l.kind === "part" && lines[i + 1] ? room + 1 : room;
    if (used + need > ROOM && page.length) {
      pages.push(page);
      page = [];
      used = 0;
    }
    page.push(l);
    used += room;
  }
  if (page.length) pages.push(page);
  return pages;
}

function Dots({
  quiz,
  passed,
}: {
  quiz: Array<boolean | null>;
  passed?: boolean;
}) {
  const right = quiz.filter((q) => q === true).length;
  return (
    <span
      className="flex items-center gap-[3px]"
      role="img"
      aria-label={`Quiz: ${right} of ${quiz.length} right${passed ? ", passed" : ""}`}
    >
      {quiz.map((q, i) => (
        <span
          key={i}
          aria-hidden
          className="block size-[7px] rounded-full"
          style={
            q === true
              ? { background: RIGHT }
              : q === false
                ? { boxShadow: `inset 0 0 0 1.5px ${MISSED}` }
                : { boxShadow: `inset 0 0 0 1px ${SOFT}88` }
          }
        />
      ))}
    </span>
  );
}

function ChapterPage({
  name,
  lines,
  side,
  number,
}: {
  name: string;
  lines: Line[];
  side: "left" | "right";
  number: number;
}) {
  return (
    <Paper side={side}>
      <div
        className="flex h-full flex-col px-7 pt-6 pb-5"
        style={{ color: INK }}
      >
        <p
          className="mb-2 text-center font-ui text-[0.55rem] uppercase tracking-[0.25em]"
          style={{ color: SOFT }}
        >
          {name}
        </p>
        <ul className="flex-1">
          {lines.map((l) =>
            l.kind === "part" ? (
              <li
                key={`p${l.part.from}`}
                className="mt-1 mb-1 border-b pb-0.5 text-[0.95rem] leading-tight"
                style={{ ...FELL, borderColor: `${SOFT}55` }}
              >
                {l.part.title}{" "}
                <span className="text-[0.75rem]" style={{ color: SOFT }}>
                  {l.part.from}–{l.part.to}
                </span>
              </li>
            ) : (
              <li
                key={l.line.chapter}
                className="grid h-[22px] grid-cols-[1.9rem_1fr_auto] items-center gap-2"
              >
                <span
                  className={cn("text-[0.95rem] tabular-nums")}
                  style={{ ...FELL, color: l.line.read ? INK : `${SOFT}aa` }}
                >
                  {l.line.chapter}
                </span>
                {l.line.quiz ? (
                  <Dots quiz={l.line.quiz} passed={l.line.passed} />
                ) : (
                  <span />
                )}
                <span className="flex w-[4.5rem] items-center justify-end gap-1 font-ui text-[0.6rem]">
                  {l.line.passed && (
                    <span
                      className="rounded-sm px-1 uppercase tracking-wider"
                      style={{
                        color: RIGHT,
                        boxShadow: `inset 0 0 0 1px ${RIGHT}88`,
                      }}
                    >
                      Quiz
                    </span>
                  )}
                  {l.line.reflected && (
                    <Feather
                      aria-label="reflected on"
                      className="size-3.5 shrink-0"
                      strokeWidth={2}
                      style={{ color: SOFT }}
                    />
                  )}
                  {l.line.read ? (
                    <Check
                      aria-label="read"
                      className="size-3.5 shrink-0"
                      strokeWidth={2.5}
                      style={{ color: INK }}
                    />
                  ) : (
                    <span className="sr-only">not read yet</span>
                  )}
                </span>
              </li>
            ),
          )}
        </ul>
        <p
          className="text-center text-[0.7rem] tabular-nums"
          style={{ ...FELL, color: SOFT }}
        >
          {number}
        </p>
      </div>
    </Paper>
  );
}

function InsideCover({
  name,
  title,
  read,
  of,
  quizzes,
  reflected,
  award,
}: {
  name: string;
  title?: string;
  read: number;
  of: number;
  quizzes?: { passed: number; of: number };
  /** Chapters reflected on (their arc's or the book's reflection written). */
  reflected?: number;
  award?: ReactNode;
}) {
  return (
    <Paper side="left">
      <div
        className="flex h-full flex-col items-center px-8 pt-10 pb-6 text-center"
        style={{ color: INK }}
      >
        <p
          className="font-ui text-[0.55rem] uppercase tracking-[0.3em]"
          style={{ color: SOFT }}
        >
          The book of
        </p>
        <p className="mt-1 text-[1.6rem] leading-tight" style={FELL}>
          {name}
        </p>
        {title && (
          <p className="mt-1 text-[0.95rem] italic leading-tight" style={FELL}>
            {title}
          </p>
        )}
        <div className="my-4 grid min-h-[92px] place-items-center">{award}</div>
        <p className="font-ui text-xs tabular-nums">
          {read} of {of} chapters read
        </p>
        {quizzes && quizzes.of > 0 && (
          <p className="mt-1 font-ui text-xs tabular-nums">
            {quizzes.passed} of {quizzes.of} chapter quizzes passed
          </p>
        )}
        {reflected !== undefined && (
          <p className="mt-1 font-ui text-xs tabular-nums">
            {reflected} of {of} chapters reflected on
          </p>
        )}
        {quizzes && quizzes.of > 0 && (
          <p
            className="mt-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-ui text-[0.6rem]"
            style={{ color: SOFT }}
          >
            <span className="flex items-center gap-1">
              <span
                className="size-[7px] rounded-full"
                style={{ background: RIGHT }}
              />
              right
            </span>
            <span className="flex items-center gap-1">
              <span
                className="size-[7px] rounded-full"
                style={{ boxShadow: `inset 0 0 0 1.5px ${MISSED}` }}
              />
              missed
            </span>
            <span className="flex items-center gap-1">
              <span
                className="size-[7px] rounded-full"
                style={{ boxShadow: `inset 0 0 0 1px ${SOFT}88` }}
              />
              not yet
            </span>
            <span className="flex items-center gap-1">
              <Feather aria-hidden className="size-2.5" strokeWidth={2} />
              reflected
            </span>
          </p>
        )}
      </div>
    </Paper>
  );
}

function Board({ s, side }: { s: CoverBook; side: "left" | "right" }) {
  const tone = COVER_TONE[spineArt(s.osis, true)] ?? COVER_TONE["dark-1"];
  return (
    <div
      className="absolute inset-0"
      style={{
        background: `radial-gradient(130% 90% at 65% 18%, ${tone[0]} 0%, ${tone[1]} 55%, ${tone[2]} 100%)`,
        borderRadius: side === "left" ? "4px 2px 2px 4px" : "2px 4px 4px 2px",
        boxShadow:
          "inset 0 0 0 1px rgba(0,0,0,.3), inset 0 0 16px rgba(0,0,0,.35)",
      }}
    />
  );
}

export function OpenBook({
  s,
  read,
  of,
  title,
  chapters,
  parts,
  award,
  won,
  reflected,
  openTo,
  settled,
  under,
  cover,
  still,
  page,
}: {
  /** One page at a time, on a phone (opening-book-phone): the page shown, the cover being 0; the lift's arrows turn it. */
  page?: number;
  /** Turned only by the celebration it is in: no clicks, keys or arrows from the reader. */
  still?: boolean;
  /** In place of the leather cover, for a celebration that changes it. */
  cover?: ReactNode;
  s: CoverBook;
  read: number;
  of: number;
  title?: string;
  chapters: ChapterLine[];
  parts: BookPart[];
  award?: ReactNode;
  won?: BookWon;
  /** Explorer plus: read and reflected on. */
  reflected?: boolean;
  openTo: number;
  settled: boolean;
  under?: ReactNode;
}) {
  const quizzes = chapters.filter((c) => c.quiz);
  const pages: ReactNode[] = [
    <div key="cover" className="absolute inset-0">
      {cover ?? (
        <BookCover
          s={s}
          read={read}
          of={of}
          width={COVER_W}
          ribbon={false}
          won={won}
          reflected={reflected}
        />
      )}
    </div>,
    <InsideCover
      key="inside"
      name={s.name}
      title={title}
      read={read}
      of={of}
      quizzes={{
        passed: quizzes.filter((c) => c.passed).length,
        of: quizzes.length,
      }}
      reflected={chapters.filter((c) => c.reflected).length}
      award={award}
    />,
    ...paginate(chapters, parts).map((lines, i) => (
      <ChapterPage
        key={`page${i}`}
        name={s.name}
        lines={lines}
        side={i % 2 === 0 ? "right" : "left"}
        number={i + 1}
      />
    )),
  ];
  // the last paper page faces the back board, so the count before it is odd
  if (pages.length % 2 === 0)
    pages.push(
      <Paper key="end" side="right">
        <span />
      </Paper>,
    );
  pages.push(<Board key="back" s={s} side="left" />);
  const leaves: [ReactNode, ReactNode][] = [];
  for (let i = 0; i < pages.length; i += 2)
    leaves.push([pages[i], pages[i + 1]]);
  const { open, moving, go } = useLeaves(
    leaves.length,
    // drawn already open there on a phone; elsewhere it is lifted closed (0)
    page === undefined ? openTo : leafOf(page),
    page === undefined ? openTo : leafOf(page),
    !still && page === undefined,
  );
  const single = page !== undefined;
  return (
    <div className={cn("relative", still && "pointer-events-none")}>
      <Leaves
        leaves={leaves}
        open={open}
        moving={moving}
        go={go}
        bare
        w={W}
        h={H}
        page={page}
      />
      {/* hung below the book, outside its box, and shown only once it has landed */}
      <div
        className={cn(
          "absolute inset-x-0 top-full mt-4 flex flex-col items-center gap-4 transition-opacity duration-300",
          !settled && "pointer-events-none",
        )}
        style={{ opacity: settled ? 1 : 0 }}
      >
        {/* on a phone the lift hangs its own 44px arrows and the link, unscaled */}
        {!single && <LeafNav open={open} n={leaves.length} go={go} onDark />}
        {!single && under}
      </div>
    </div>
  );
}

/**
 * A book of the Bible on My Journey (Rob, 2026-12-12): its leather cover,
 * which opens like a passport onto every chapter, read or not, with the
 * latest answers to its chapter quiz as dots.
 */
export function OpeningBook({
  s,
  read,
  of,
  title,
  chapters,
  parts,
  award,
  won,
  reflected,
  tilt = 0,
  next,
  width = 112,
  under,
  openOnHash,
}: {
  s: CoverBook;
  read: number;
  of: number;
  /** The book's award title, under its name inside. */
  title?: string;
  chapters: ChapterLine[];
  parts: BookPart[];
  /** The book's stamp or seal, inside the cover. */
  award?: ReactNode;
  /** What the book has won, shown as diamonds on the cover's bar. */
  won?: BookWon;
  /** Explorer plus: read and reflected on, a small diamond inside the open one. */
  reflected?: boolean;
  /** A slight lean, as books stand on a shelf. */
  tilt?: number;
  /** The chapter to open at: the first not yet read. */
  next: number;
  width?: number;
  under?: ReactNode;
  /** Opens itself when the address ends with this hash. */
  openOnHash?: string;
}) {
  // the page that chapter is on (the cover and inside cover come first)
  const pages = paginate(chapters, parts);
  const page = pages.findIndex((p) =>
    p.some((l) => l.kind === "chapter" && l.line.chapter === next),
  );
  // cover, inside cover, the chapter pages, an end paper if the count is even, the back board
  const inner = 2 + pages.length;
  const total = inner + (inner % 2 === 0 ? 1 : 0) + 1;
  const openAt = read === 0 ? 1 : Math.floor((Math.max(0, page) + 2 + 1) / 2);
  // the name says what the cover says ("the book of Ruth"), so a voice
  // command naming what's seen reaches it (WCAG 2.5.3, label in name)
  const t = coverTitle(s.name, s.genre);
  const cover = [t.above, t.big, t.below].filter(Boolean).join(" ");
  return (
    <LiftBook
      label={`Open ${cover}: ${read} of ${of} chapters read`}
      title={s.name}
      openAt={openAt}
      openOnHash={openOnHash}
      tilt={tilt}
      width={width}
      w={W}
      h={H}
      cover={
        <BookCover
          s={s}
          read={read}
          of={of}
          width={COVER_W}
          won={won}
          reflected={reflected}
        />
      }
      pages={total}
      underOnPhone={under}
      openPage={read === 0 ? 1 : Math.max(0, page) + 2}
      book={(turn, settled, single) => (
        <OpenBook
          s={s}
          read={read}
          of={of}
          title={title}
          chapters={chapters}
          parts={parts}
          award={award}
          won={won}
          reflected={reflected}
          openTo={single ? 0 : turn}
          page={single ? turn : undefined}
          settled={settled}
          under={under}
        />
      )}
      below={under ? 96 : 52}
    />
  );
}
