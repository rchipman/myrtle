"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Flower } from "@/components/myrtle/brand";
import { DRAWINGS, INK, PAPER, Stamp, type Frame } from "./stamp";

/**
 * Mock (Rob, 2026-12-11): the passport as a little book you can flip
 * through. The cover tracks the stamps for each arc; inside, one page per
 * arc. Dev only.
 */

type Stop = {
  id: string;
  place: string;
  date: string;
  drawing?: keyof typeof DRAWINGS;
  frame?: Frame;
  got?: boolean;
  side?: Stop[];
};

type Arc = {
  n: string;
  title: string;
  books: string;
  ink: string;
  stops: Stop[];
};

const FRAMES: Frame[] = [
  "seal",
  "square",
  "dashed",
  "diamond",
  "rings",
  "circle",
];

const s = (
  id: string,
  place: string,
  date = "",
  rest: Partial<Stop> = {},
): Stop => ({ id, place, date, ...rest });

/** Arcs 1 and 2 as far as the mock reader has come; the rest not reached. */
const ARCS: Arc[] = [
  {
    n: "I",
    title: "In the Beginning",
    books: "Genesis",
    ink: INK.green,
    stops: [
      s("eden", "EDEN", "Before history", { drawing: "eden", got: true }),
      s("babel", "BABEL", "The distant past", { drawing: "babel", got: true }),
      s("moriah", "MORIAH", "About 2000 BC", { drawing: "moriah", got: true }),
      s("peniel", "PENIEL", "Jacob's day", { drawing: "peniel", got: true }),
      s("egypt", "EGYPT", "Joseph's day", {
        drawing: "egypt",
        got: true,
        side: [
          s("uz", "UZ", "Long ago", {
            drawing: "uz",
            frame: "circle",
            got: true,
          }),
        ],
      }),
    ],
  },
  {
    n: "II",
    title: "Out of Egypt",
    books: "Exodus to Deuteronomy",
    ink: INK.blue,
    stops: [
      s("horeb", "HOREB", "1400s or 1200s BC", { drawing: "horeb", got: true }),
      s("sea", "THE SEA", "Months later", { drawing: "sea", got: true }),
      s("sinai", "SINAI", "Three months on", { side: [s("feasts", "FEASTS")] }),
      s("moab", "MOAB", "Forty years on"),
    ],
  },
  {
    n: "III",
    title: "A Land and a King",
    books: "Joshua to 2 Samuel",
    ink: INK.bronze,
    stops: [
      s("jericho", "JERICHO"),
      s("judges", "SHILOH", "", { side: [s("ruth", "BETHLEHEM")] }),
      s("ramah", "RAMAH"),
      s("zion", "ZION", "", { side: [s("psalms", "PSALMS")] }),
    ],
  },
  {
    n: "IV",
    title: "Kingdoms Fall and Rise",
    books: "1 Kings to Nehemiah",
    ink: INK.red,
    stops: [
      s("temple", "THE TEMPLE", "", { side: [s("wisdom", "WISDOM")] }),
      s("split", "SHECHEM", "", {
        side: [s("jonah", "NINEVEH"), s("prophets", "PROPHETS")],
      }),
      s("fall", "SAMARIA"),
      s("exile", "BABYLON"),
      s("home", "JERUSALEM", "", {
        side: [s("esther", "SUSA"), s("between", "MODIIN")],
      }),
    ],
  },
  {
    n: "V",
    title: "The King Has Come",
    books: "The four Gospels",
    ink: INK.violet,
    stops: [
      s("word", "BETHLEHEM", "", { side: [s("christmas", "THE MANGER")] }),
      s("follow", "GALILEE"),
      s("kingdom", "THE MOUNT"),
      s("who", "CAESAREA"),
      s("cross", "GOLGOTHA"),
      s("risen", "THE TOMB"),
    ],
  },
  {
    n: "VI",
    title: "To the Ends of the Earth",
    books: "Acts and the letters",
    ink: INK.silver,
    stops: [
      s("spirit", "PENTECOST"),
      s("door", "ANTIOCH", "", { side: [s("letters", "LETTERS")] }),
      s("rome", "ROME"),
    ],
  },
  {
    n: "VII",
    title: "All Things New",
    books: "Revelation",
    ink: INK.gold,
    stops: [s("lamb", "PATMOS"), s("new", "NEW JERUSALEM")],
  },
];

const LEATHER = "#2f4a35";
const FOIL = "#d4b56a";

function count(arc: Arc) {
  const main = arc.stops.length;
  const got = arc.stops.filter((x) => x.got).length;
  const sides = arc.stops.flatMap((x) => x.side ?? []);
  return {
    main,
    got,
    sides: sides.length,
    sidesGot: sides.filter((x) => x.got).length,
    all: got === main,
  };
}

// ---- pages

function Paper({
  children,
  side,
}: {
  children: ReactNode;
  side: "left" | "right";
}) {
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{
        background: PAPER,
        boxShadow:
          side === "right"
            ? "inset 14px 0 18px -14px rgba(80,60,20,.35), 0 4px 10px rgba(40,30,10,.12)"
            : "inset -14px 0 18px -14px rgba(80,60,20,.35), 0 4px 10px rgba(40,30,10,.12)",
        borderRadius: side === "right" ? "0 6px 6px 0" : "6px 0 0 6px",
      }}
    >
      {children}
    </div>
  );
}

function Leather({
  children,
  side,
}: {
  children?: ReactNode;
  side: "left" | "right";
}) {
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{
        background: `radial-gradient(120% 90% at 30% 20%, #3b5b42 0%, ${LEATHER} 55%, #233a29 100%)`,
        borderRadius: side === "right" ? "2px 8px 8px 2px" : "8px 2px 2px 8px",
        boxShadow:
          "inset 0 0 0 1px rgba(0,0,0,.25), inset 0 0 22px rgba(0,0,0,.35)",
      }}
    >
      {children}
    </div>
  );
}

function Cover() {
  const total = ARCS.reduce((n, a) => n + count(a).got + count(a).sidesGot, 0);
  const of = ARCS.reduce((n, a) => n + count(a).main + count(a).sides, 0);
  return (
    <Leather side="right">
      <div
        className="absolute inset-[10px] rounded-[4px] border"
        style={{ borderColor: `${FOIL}66` }}
      />
      <div
        className="relative flex h-full flex-col items-center px-6 pt-7 text-center"
        style={{ color: FOIL }}
      >
        <p className="font-ui text-[0.6rem] uppercase tracking-[0.32em] opacity-80">
          Myrtle
        </p>
        <svg
          viewBox="-24 -24 48 48"
          width={44}
          height={44}
          className="mt-2"
          aria-hidden
        >
          <g
            style={
              {
                "--gilt": "transparent",
                "--flower-line": FOIL,
                "--flower-heart": FOIL,
              } as CSSProperties
            }
          >
            <Flower detail={false} />
          </g>
        </svg>
        <h3
          className="mt-2 text-[1.35rem] leading-tight tracking-[0.12em]"
          style={{ fontFamily: "var(--font-im-fell), Georgia, serif" }}
        >
          THE WHOLE STORY
        </h3>
        <p className="font-ui text-[0.6rem] uppercase tracking-[0.3em] opacity-80">
          Passport
        </p>

        {/* The tracker: one row per arc, a pip per stop, a small diamond per side stop. */}
        <ul className="mt-5 w-full space-y-[7px]">
          {ARCS.map((a) => {
            const c = count(a);
            return (
              <li
                key={a.n}
                className="grid grid-cols-[1.6rem_1fr_auto] items-center gap-2 text-left"
              >
                <span
                  className="text-right text-[0.7rem]"
                  style={{
                    fontFamily: "var(--font-im-fell), Georgia, serif",
                    opacity: c.got ? 1 : 0.6,
                  }}
                >
                  {a.n}
                </span>
                <span className="flex items-center gap-[5px]">
                  {a.stops.map((x) => (
                    <span key={x.id} className="flex items-center gap-[3px]">
                      <span
                        className="block size-[9px] rounded-full border"
                        style={{
                          borderColor: FOIL,
                          background: x.got ? FOIL : "transparent",
                          opacity: x.got ? 1 : 0.55,
                        }}
                      />
                      {(x.side ?? []).map((y) => (
                        <span
                          key={y.id}
                          className="block size-[6px] rotate-45 border"
                          style={{
                            borderColor: FOIL,
                            background: y.got ? FOIL : "transparent",
                            opacity: y.got ? 1 : 0.55,
                          }}
                        />
                      ))}
                    </span>
                  ))}
                </span>
                <span className="font-ui text-[0.58rem] tabular-nums opacity-75">
                  {c.all ? "✓" : `${c.got}/${c.main}`}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-auto pb-6 font-ui text-[0.6rem] uppercase tracking-[0.2em] opacity-75">
          {total} of {of} stamps
        </p>
      </div>
    </Leather>
  );
}

function InsideCover() {
  return (
    <Paper side="left">
      <div className="flex h-full flex-col justify-center gap-3 px-7 text-center text-[#5e5240]">
        <p className="font-ui text-[0.6rem] uppercase tracking-[0.25em] text-[#8a7b5f]">
          This passport
        </p>
        <p
          className="text-[1.05rem] leading-snug"
          style={{ fontFamily: "var(--font-im-fell), Georgia, serif" }}
        >
          Every stop on the Whole Story stamps a page. Side stops leave a
          smaller stamp beside the stop they branch from. Finish an arc and its
          award goes at the foot of the page.
        </p>
        <div className="mx-auto mt-2 flex items-center gap-3 font-ui text-[0.6rem] text-[#8a7b5f]">
          <span className="flex items-center gap-1">
            <span className="block size-[9px] rounded-full bg-[#8a7b5f]" /> stop
          </span>
          <span className="flex items-center gap-1">
            <span className="block size-[6px] rotate-45 bg-[#8a7b5f]" /> side
            stop
          </span>
        </div>
      </div>
    </Paper>
  );
}

function ArcPage({
  arc,
  index,
  side,
}: {
  arc: Arc;
  index: number;
  side: "left" | "right";
}) {
  const c = count(arc);
  let k = 0;
  return (
    <Paper side={side}>
      <div className="flex h-full flex-col px-4 pb-3 pt-4">
        <div className="border-b border-[#d8caa9] pb-1.5 font-ui uppercase text-[#7a6b4f]">
          <p className="text-[0.6rem] tracking-[0.16em]">
            Arc {arc.n} · {arc.title}
          </p>
          <p className="text-[0.5rem] tracking-[0.14em] text-[#a3967a]">
            {arc.books}
          </p>
        </div>
        <div className="mt-2 grid flex-1 grid-cols-3 content-start items-center justify-items-center gap-x-1 gap-y-1">
          {arc.stops.flatMap((x) => {
            const main = (
              <Stamp
                key={x.id}
                id={`fp-${x.id}`}
                place={x.place}
                date={x.date}
                drawing={x.drawing ?? "uz"}
                frame={x.frame ?? FRAMES[(index * 2 + k++) % FRAMES.length]}
                ink={arc.ink}
                state={x.got ? "inked" : "empty"}
                size={80}
              />
            );
            const sides = (x.side ?? []).map((y) => (
              <Stamp
                key={y.id}
                id={`fp-${y.id}`}
                place={y.place}
                date={y.date}
                drawing={y.drawing ?? "uz"}
                frame={y.frame ?? "circle"}
                ink={arc.ink}
                state={y.got ? "inked" : "empty"}
                size={58}
              />
            ));
            return [main, ...sides];
          })}
          <div
            className="grid size-[60px] place-items-center rounded-full border border-dashed text-center font-ui text-[0.5rem] leading-tight"
            style={{
              borderColor: c.all ? arc.ink : "#c2b391",
              color: c.all ? arc.ink : "#a3967a",
            }}
          >
            {c.all ? "Arc award" : "Award"}
          </div>
        </div>
        <div className="flex justify-between font-ui text-[0.55rem] text-[#a3967a]">
          <span>
            {c.got} of {c.main} stops
            {c.sides ? ` · ${c.sidesGot} of ${c.sides} side` : ""}
          </span>
          <span>{index + 1}</span>
        </div>
      </div>
    </Paper>
  );
}

function Endpaper({
  side,
  children,
}: {
  side: "left" | "right";
  children?: ReactNode;
}) {
  return (
    <Paper side={side}>
      <div className="flex h-full items-center justify-center px-8 text-center text-[#8a7b5f]">
        {children}
      </div>
    </Paper>
  );
}

function BackCover() {
  return (
    <Leather side="left">
      <div
        className="absolute inset-[10px] rounded-[4px] border"
        style={{ borderColor: `${FOIL}55` }}
      />
      <div
        className="flex h-full items-end justify-center pb-8 font-ui text-[0.55rem] uppercase tracking-[0.3em]"
        style={{ color: `${FOIL}aa` }}
      >
        myrtlebible.org
      </div>
    </Leather>
  );
}

// ---- the book: each leaf has a front (a right-hand page) and a back (the next left-hand page)

const W = 260;
const H = 370;

export function FlipPassport() {
  const pages: ReactNode[] = [
    <Cover key="cover" />,
    <InsideCover key="inside" />,
    ...ARCS.map((a, i) => (
      <ArcPage
        key={a.n}
        arc={a}
        index={i}
        side={i % 2 === 0 ? "right" : "left"}
      />
    )),
    <Endpaper key="notes" side="left">
      <p
        className="text-[0.95rem]"
        style={{ fontFamily: "var(--font-im-fell), Georgia, serif" }}
      >
        The story goes on.
      </p>
    </Endpaper>,
    <Endpaper key="inside-back" side="right" />,
    <BackCover key="back" />,
  ];
  const leaves: [ReactNode, ReactNode][] = [];
  for (let i = 0; i < pages.length; i += 2)
    leaves.push([pages[i], pages[i + 1]]);
  const n = leaves.length;

  const [open, setOpen] = useState(0); // leaves turned
  const [moving, setMoving] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const go = useCallback(
    (to: number) => {
      const next = Math.max(0, Math.min(n, to));
      if (next === open) return;
      setMoving(next > open ? open : next);
      setOpen(next);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setMoving(null), 750);
    },
    [n, open],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(open + 1);
      if (e.key === "ArrowLeft") go(open - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, open]);

  // Closed, the cover sits centred; open, the spread; at the end, the back cover centred.
  const shift = open === 0 ? -W / 2 : open === n ? W / 2 : 0;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="overflow-x-auto pb-2">
        <div
          style={{ width: W * 2, height: H, perspective: 2000 }}
          className="relative"
        >
          <div
            className="absolute inset-0"
            style={{
              transform: `translateX(${shift}px)`,
              transition: "transform .7s ease",
              transformStyle: "preserve-3d",
            }}
          >
            {leaves.map(([front, back], i) => {
              const turned = i < open;
              return (
                <div
                  key={i}
                  className="absolute top-0"
                  style={{
                    left: W,
                    width: W,
                    height: H,
                    transformOrigin: "left center",
                    transformStyle: "preserve-3d",
                    transform: `rotateY(${turned ? -180 : 0}deg)`,
                    transition: "transform .7s cubic-bezier(.3,.1,.25,1)",
                    zIndex: moving === i ? 100 : turned ? i + 1 : n - i,
                  }}
                >
                  <button
                    type="button"
                    aria-label="Turn the page"
                    onClick={() => go(i + 1)}
                    className="absolute inset-0 cursor-pointer text-left"
                    style={{
                      backfaceVisibility: "hidden",
                    }}
                  >
                    {front}
                  </button>
                  <button
                    type="button"
                    aria-label="Turn back"
                    onClick={() => go(i)}
                    className="absolute inset-0 cursor-pointer text-left"
                    style={{
                      backfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                    }}
                  >
                    {back}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3 font-ui text-sm text-ink-muted">
        <button
          type="button"
          onClick={() => go(open - 1)}
          disabled={open === 0}
          className="flex items-center gap-1 rounded-full border border-rule px-3 py-1 disabled:opacity-40"
        >
          <ArrowLeft aria-hidden className="size-4" /> Back
        </button>
        <span className="tabular-nums">
          {open === 0
            ? "Cover"
            : open === n
              ? "Back cover"
              : `Pages ${open * 2 - 1}–${open * 2}`}
        </span>
        <button
          type="button"
          onClick={() => go(open + 1)}
          disabled={open === n}
          className="flex items-center gap-1 rounded-full border border-rule px-3 py-1 disabled:opacity-40"
        >
          Turn <ArrowRight aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  );
}
