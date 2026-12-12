import { notFound } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Mock (Rob, 2026-12-11): The Whole Story's passport, a stamp for every stop,
 * main road and side stops alike, each with a simple line drawing. Claude
 * draws them first; if they don't work, Gemini tries. Dev only.
 */

// ---- the line drawings: a 64 by 64 box, strokes only (fills only to hide what's behind)

type Drawing = (paper: string) => ReactNode;

const DRAWINGS: Record<string, Drawing> = {
  eden: () => (
    <>
      <path d="M22 34 C14 34 12 24 19 21 C18 13 28 9 33 14 C37 8 48 11 47 19 C54 21 53 33 45 33 Z" />
      <path d="M30 33 V50 M35 33 V50 M32.5 33 V27 M32.5 30 L28 26 M32.5 29 L37 25" />
      <circle cx="24" cy="26" r="1.6" fill="currentColor" />
      <circle cx="42" cy="23" r="1.6" fill="currentColor" />
      <circle cx="38" cy="29" r="1.6" fill="currentColor" />
      <path d="M14 50 Q32 47 50 50" />
      <path d="M10 55 Q15 52 20 55 T30 55 T40 55 T50 55" />
      <path d="M16 59.5 Q21 56.5 26 59.5 T36 59.5 T46 59.5" />
    </>
  ),
  babel: () => (
    <>
      <path d="M8 54 H56" />
      <path d="M13 54 V46 H51 V54 M18 46 V38 H46 V46 M23 38 V30 H41 V38 M27 30 V23 H37 V30" />
      <path d="M30 54 L31 30 M34 54 L33 30" />
      <path d="M17 50 H22 M42 50 H47 M22 42 H26 M38 42 H42" />
      <path d="M29.5 23 L30.5 19 M34.5 23 L33.5 18" />
      <path d="M43 15 q2.5 -4.5 7 -1.5 q4.5 -1.5 5.5 3 H43 Z" />
    </>
  ),
  moriah: () => (
    <>
      <path d="M6 55 L24 30 L30 37 L36 28 L58 55" />
      <path d="M31 28 H41 V21 H31 Z M31 24.5 H41 M36 21 V24.5" />
      <path d="M36 19 C33 15 35 12 36 8 C38 12 40 15 36 19 Z" />
      <path d="M42 48 q3 -5 6 0 q3 -5 6 0" />
      <path d="M47 43 a3 3 0 1 1 3.5 3" />
    </>
  ),
  peniel: () => (
    <>
      <path d="M22 39 A10 10 0 0 1 42 39" />
      <path d="M19.8 35.6 L15.1 33.8 M23.6 30 L20.4 26.2 M32 27 V22 M40.4 30 L43.6 26.2 M44.2 35.6 L48.9 33.8" />
      <path d="M6 43 Q18 36 30 41 Q42 36 58 42" />
      <path d="M8 50 Q14 47 20 50 T32 50 T44 50 T56 50" />
      <path d="M12 55.5 Q18 52.5 24 55.5 T36 55.5 T48 55.5" />
    </>
  ),
  egypt: () => (
    <>
      <path d="M7 51 L21 30 L35 51 Z M21 30 L25 51" />
      <path d="M46 40 L40 21 M46 40 L44 19 M46 40 L48 19 M46 40 L52 21 M46 40 L42 51 M46 40 L46 52 M46 40 L50 51" />
      <path d="M42.5 40 H49.5" />
      <path d="M40 21 l-1.2 -4 M44 19 v-4.2 M48 19 v-4.2 M52 21 l1.2 -4" />
      <path d="M6 57 Q12 54 18 57 T30 57 T42 57 T56 57" />
    </>
  ),
  horeb: (paper) => (
    <>
      <path d="M10 55 H54" />
      <path
        d="M18 52 C12 50 12 43 18 41 C17 35 25 32 29 36 C32 31 40 32 41 37 C47 36 51 43 47 47 C51 51 46 55 42 52 Z"
        fill={paper}
      />
      <path d="M24 37 C21 31 24 27 25 22 C28 27 30 31 27 37" />
      <path d="M33 34 C30 26 33 21 34 13 C38 20 40 27 36 34" />
      <path d="M41 37 C39 32 41 29 43 25 C46 30 46 34 44 37" />
      <path d="M22 46 q3 -2 5 0 M34 45 q3 -2 5 0" />
    </>
  ),
  sea: () => (
    <>
      <path d="M6 56 H58" />
      <path d="M8 56 V30 C8 22 17 20 18 27 C19 31 15 32 14 29 M18 28 V56" />
      <path d="M56 56 V30 C56 22 47 20 46 27 C45 31 49 32 50 29 M46 28 V56" />
      <path d="M9 38 Q12.5 36 16 38 M9 46 Q12.5 44 16 46 M48 38 Q51.5 36 55 38 M48 46 Q51.5 44 55 46" />
      <path d="M32 56 V26" strokeDasharray="2.5 3" />
      <path d="M29 30 L32 25 L35 30" />
    </>
  ),
  sinai: (paper) => (
    <>
      <path d="M4 52 L20 30 L28 38 L36 25 L60 52" />
      <path d="M17 57 V41 a6.5 6.5 0 0 1 13 0 V57 Z" fill={paper} />
      <path d="M34 57 V41 a6.5 6.5 0 0 1 13 0 V57 Z" fill={paper} />
      <path d="M20.5 45 H26.5 M20.5 49 H26.5 M20.5 53 H26.5 M37.5 45 H43.5 M37.5 49 H43.5 M37.5 53 H43.5" />
    </>
  ),
  moab: () => (
    <>
      <path d="M6 55 Q30 52 58 55" />
      <path d="M9 54 L23 33 L37 54 M23 33 V40 M19 54 L23 44 L27 54" />
      <path d="M21 33 L23 29 L25 33" />
      <path d="M47 53 C43 47 51 43 47 37 C43 31 51 27 47 21 C45 17 49 13 52 15" />
      <path d="M53 50 C50 46 55 43 53 39" />
    </>
  ),
  uz: () => (
    <>
      <path d="M11 13 C20 18 44 9 53 14" />
      <path d="M15 21 C24 26 41 17 49 22" />
      <path d="M20 29 C27 33 38 26 44 30" />
      <path d="M24 37 C29 40 35 35 40 38" />
      <path d="M28 44 C30 46 34 43 36 45" />
      <path d="M31 50 L32 54" />
      <path d="M8 57 H56" />
    </>
  ),
};

// ---- a stamp

type Shape = "circle" | "rect" | "oval" | "octagon";
type State = "inked" | "ghost" | "empty";

const INK = {
  green: "#4f6a4b",
  blue: "#33508a",
  red: "#9a3a31",
  violet: "#5f4a8b",
  brown: "#6e4a2a",
} as const;

const PAPER = "#f4ecda";

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

function Stamp({
  id,
  place,
  date,
  drawing,
  shape = "circle",
  ink = INK.green,
  state = "inked",
  size = 132,
}: {
  id: string;
  place: string;
  date: string;
  drawing: keyof typeof DRAWINGS;
  shape?: Shape;
  ink?: string;
  state?: State;
  size?: number;
}) {
  const h = hash(id);
  const tilt = state === "empty" ? 0 : ((h % 17) - 8) * 1.1;
  const color = state === "ghost" ? "#a49d90" : ink;
  const fid = `wear-${id}`;
  const text = {
    fill: color,
    stroke: "none",
    fontSize: 11,
    letterSpacing: 1.4,
    style: { fontFamily: "var(--font-ui)", fontWeight: 650 },
    textAnchor: "middle" as const,
  };
  const small = {
    ...text,
    fontSize: 8.5,
    letterSpacing: 1,
    style: { ...text.style, fontWeight: 550 },
  };

  // Frame and text per shape.
  let frame: ReactNode;
  let words: ReactNode;
  let art = { x: 60, y: 60, s: 0.78 };
  if (shape === "circle") {
    frame = (
      <>
        <circle cx="60" cy="60" r="56" />
        <circle cx="60" cy="60" r="38" strokeWidth={1.2} />
      </>
    );
    words = (
      <>
        <defs>
          <path id={`${id}-top`} d="M 13 60 A 47 47 0 0 1 107 60" />
          <path id={`${id}-foot`} d="M 13 60 A 47 47 0 0 0 107 60" />
        </defs>
        <text {...text} dominantBaseline="central">
          <textPath href={`#${id}-top`} startOffset="50%">
            {place}
          </textPath>
        </text>
        <text {...small} dominantBaseline="central">
          <textPath href={`#${id}-foot`} startOffset="50%">
            {date.toUpperCase()}
          </textPath>
        </text>
        <path d="M 10 60 h5 M 105 60 h5" strokeWidth={1.4} />
      </>
    );
    art = { x: 60, y: 60, s: 1.02 };
  } else {
    if (shape === "rect")
      frame = (
        <>
          <rect x="5" y="14" width="110" height="92" rx="9" />
          <rect
            x="10"
            y="19"
            width="100"
            height="82"
            rx="5"
            strokeWidth={1.1}
          />
        </>
      );
    else if (shape === "oval")
      frame = (
        <>
          <ellipse cx="60" cy="60" rx="56" ry="47" />
          <ellipse cx="60" cy="60" rx="50" ry="41" strokeWidth={1.1} />
        </>
      );
    else
      frame = (
        <>
          <path d="M38 6 H82 L114 38 V82 L82 114 H38 L6 82 V38 Z" />
          <path
            d="M40 11 H80 L109 40 V80 L80 109 H40 L11 80 V40 Z"
            strokeWidth={1.1}
          />
        </>
      );
    const top = shape === "octagon" ? 26 : shape === "oval" ? 36 : 32;
    const foot = shape === "octagon" ? 95 : shape === "oval" ? 88 : 93;
    words = (
      <>
        <text {...text} x="60" y={top}>
          {place}
        </text>
        <text
          {...small}
          x="60"
          y={foot}
          {...(date.length > (shape === "rect" ? 13 : 9)
            ? {
                textLength: shape === "rect" ? 84 : 62,
                lengthAdjust: "spacingAndGlyphs" as const,
              }
            : {})}
        >
          {date.toUpperCase()}
        </text>
      </>
    );
    art = { x: 60, y: 61, s: 0.86 };
  }

  if (state === "empty")
    return (
      <svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        aria-label={`${place}: not reached yet`}
      >
        <g
          fill="none"
          stroke="#b9b1a2"
          strokeWidth={1.3}
          strokeDasharray="3 3.5"
        >
          {shape === "circle" ? (
            <circle cx="60" cy="60" r="56" />
          ) : shape === "rect" ? (
            <rect x="5" y="14" width="110" height="92" rx="9" />
          ) : shape === "oval" ? (
            <ellipse cx="60" cy="60" rx="56" ry="47" />
          ) : (
            <path d="M38 6 H82 L114 38 V82 L82 114 H38 L6 82 V38 Z" />
          )}
        </g>
      </svg>
    );

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      role="img"
      aria-label={`${place} stamp, ${date}`}
      style={{
        transform: `rotate(${tilt}deg)`,
        opacity: state === "ghost" ? 0.55 : 0.92,
        mixBlendMode: "multiply",
      }}
    >
      <defs>
        {/* Worn ink: knock small specks out of the stamp, different for each. */}
        <filter id={fid} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="1.3"
            numOctaves="1"
            seed={h % 97}
            result="n"
          />
          <feColorMatrix
            in="n"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -9 6.2"
            result="m"
          />
          <feComposite in="SourceGraphic" in2="m" operator="in" />
        </filter>
      </defs>
      <g
        filter={state === "inked" ? `url(#${fid})` : undefined}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color }}
      >
        {frame}
        {words}
        <g
          transform={`translate(${art.x - 32 * art.s} ${art.y - 32 * art.s}) scale(${art.s})`}
          strokeWidth={2.3}
        >
          {DRAWINGS[drawing](PAPER)}
        </g>
      </g>
    </svg>
  );
}

// ---- the stops in the mock

type Stop = {
  id: string;
  place: string;
  date: string;
  drawing: keyof typeof DRAWINGS;
  shape: Shape;
  side?: Stop;
};

const ARC1: Stop[] = [
  {
    id: "eden",
    place: "EDEN",
    date: "Before history",
    drawing: "eden",
    shape: "circle",
  },
  {
    id: "babel",
    place: "BABEL",
    date: "The distant past",
    drawing: "babel",
    shape: "rect",
  },
  {
    id: "moriah",
    place: "MORIAH",
    date: "About 2000 BC",
    drawing: "moriah",
    shape: "oval",
  },
  {
    id: "peniel",
    place: "PENIEL",
    date: "Two generations on",
    drawing: "peniel",
    shape: "octagon",
  },
  {
    id: "egypt",
    place: "EGYPT",
    date: "One generation on",
    drawing: "egypt",
    shape: "circle",
    side: {
      id: "uz",
      place: "UZ",
      date: "The patriarchs' age",
      drawing: "uz",
      shape: "oval",
    },
  },
];

const ARC2: Stop[] = [
  {
    id: "horeb",
    place: "HOREB",
    date: "1400s or 1200s BC",
    drawing: "horeb",
    shape: "rect",
  },
  {
    id: "sea",
    place: "THE SEA",
    date: "Months later",
    drawing: "sea",
    shape: "circle",
  },
  {
    id: "sinai",
    place: "SINAI",
    date: "Three months on",
    drawing: "sinai",
    shape: "octagon",
  },
  {
    id: "moab",
    place: "MOAB",
    date: "Forty years on",
    drawing: "moab",
    shape: "oval",
  },
];

function PassportPage({
  arc,
  title,
  stops,
  ink,
  states,
  uniform = false,
  page,
}: {
  arc: number;
  title: string;
  stops: Stop[];
  ink: string;
  states: State[];
  uniform?: boolean;
  page: number;
}) {
  return (
    <div
      className="relative w-full max-w-[34rem] overflow-hidden rounded-md px-5 pb-10 pt-6 shadow-md"
      style={{
        background: PAPER,
        backgroundImage:
          "repeating-radial-gradient(circle at 30% 20%, rgba(120,100,60,.045) 0 1px, transparent 1px 7px), repeating-radial-gradient(circle at 80% 90%, rgba(80,100,120,.04) 0 1px, transparent 1px 9px)",
        border: "1px solid #ddd0b4",
      }}
    >
      <div className="flex items-baseline justify-between border-b border-[#d8caa9] pb-2 font-ui text-[0.7rem] uppercase tracking-[0.18em] text-[#7a6b4f]">
        <span>
          Arc {arc} · {title}
        </span>
        <span>{page}</span>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-3">
        {stops.flatMap((s, i) => [
          <div key={s.id} className="flex justify-center">
            <Stamp
              {...s}
              shape={uniform ? "circle" : s.shape}
              ink={ink}
              state={states[i] ?? "empty"}
            />
          </div>,
          ...(s.side
            ? [
                <div
                  key={s.side.id}
                  className="flex flex-col items-center justify-center gap-1"
                >
                  <Stamp
                    {...s.side}
                    shape={uniform ? "circle" : s.side.shape}
                    ink={ink}
                    state={states[i] ?? "empty"}
                    size={96}
                  />
                  <span className="font-ui text-[0.65rem] uppercase tracking-[0.14em] text-[#8a7b5f]">
                    Side stop
                  </span>
                </div>,
              ]
            : []),
        ])}
        <div className="flex flex-col items-center justify-center gap-1 text-center font-ui text-[0.7rem] text-[#8a7b5f]">
          <div className="grid size-[5.5rem] place-items-center rounded-full border border-dashed border-[#c2b391]">
            Arc award
          </div>
          <span>waits at the end of the page</span>
        </div>
      </div>
    </div>
  );
}

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="max-w-prose space-y-1">
        <h2 className="type-headline-s">{title}</h2>
        <p className="font-ui text-sm text-ink-muted">{note}</p>
      </div>
      <div className="flex flex-wrap items-start gap-6">{children}</div>
    </section>
  );
}

export default function PassportMock() {
  if (process.env.NODE_ENV === "production") notFound();
  const all = [...ARC1, ARC1[4].side!, ...ARC2];
  return (
    <main className="mx-auto max-w-6xl space-y-12 px-6 py-10">
      <header className="max-w-prose space-y-2">
        <p className="type-kicker">Mock · The Whole Story</p>
        <h1 className="type-headline-m">The passport</h1>
        <p className="font-reading text-lg text-ink-muted">
          A stamp for every stop: the place, when it happens and a simple line
          drawing. Side stops get a smaller stamp tucked beside the stop they
          branch from. One page per arc, with the arc&rsquo;s award at the end.
          The drawings here are Claude&rsquo;s; if they don&rsquo;t work, Gemini
          tries.
        </p>
      </header>

      <Section
        title="A. Like real passport stamps"
        note="Different shapes, one ink colour per arc, each pressed a little crooked with worn ink. Arc 1 is done up to Egypt with the Job side stop; Arc 2 is reached as far as the sea."
      >
        <PassportPage
          arc={1}
          title="In the Beginning"
          stops={ARC1}
          ink={INK.green}
          states={["inked", "inked", "inked", "inked", "inked"]}
          page={1}
        />
        <PassportPage
          arc={2}
          title="Out of Egypt"
          stops={ARC2}
          ink={INK.blue}
          states={["inked", "inked", "ghost", "empty"]}
          page={2}
        />
      </Section>

      <Section
        title="B. One shape, like the Explorer stamp"
        note="Every stamp a circle, so the passport reads as one set with the book stamps. Calmer, less like travel."
      >
        <PassportPage
          arc={1}
          title="In the Beginning"
          stops={ARC1}
          ink={INK.green}
          states={["inked", "inked", "inked", "inked", "inked"]}
          uniform
          page={1}
        />
      </Section>

      <Section
        title="Stops not reached yet"
        note="Left: a faint grey stamp, like the quiz stamp before you answer, so you can see what's ahead. Right: an empty dashed space, so each stamp is a surprise."
      >
        <div
          className="flex gap-6 rounded-md p-4"
          style={{ background: PAPER }}
        >
          <Stamp
            id="ghost-sinai"
            place="SINAI"
            date="Three months on"
            drawing="sinai"
            shape="octagon"
            state="ghost"
          />
          <Stamp
            id="empty-sinai"
            place="SINAI"
            date="Three months on"
            drawing="sinai"
            shape="octagon"
            state="empty"
          />
        </div>
      </Section>

      <Section
        title="Ink colours"
        note="One per arc in A. Seven arcs need seven inks; these five are a start."
      >
        <div
          className="flex flex-wrap gap-3 rounded-md p-4"
          style={{ background: PAPER }}
        >
          {Object.entries(INK).map(([name, ink]) => (
            <Stamp
              key={name}
              id={`ink-${name}`}
              place={name.toUpperCase()}
              date="Ink"
              drawing="sea"
              shape="circle"
              ink={ink}
              size={104}
            />
          ))}
        </div>
      </Section>

      <Section
        title="The drawings on their own"
        note="Ten so far: Arc 1, Arc 2 and the Job side stop. Judge these: if they read as clumsy, Gemini gets the job."
      >
        <div
          className="grid grid-cols-2 gap-4 rounded-md p-4 sm:grid-cols-5"
          style={{ background: PAPER }}
        >
          {all.map((s) => (
            <figure key={s.id} className="flex flex-col items-center gap-1">
              <svg
                viewBox="0 0 64 64"
                width={120}
                height={120}
                fill="none"
                stroke={INK.brown}
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ color: INK.brown }}
                aria-label={s.place}
              >
                {DRAWINGS[s.drawing](PAPER)}
              </svg>
              <figcaption className="font-ui text-xs text-ink-muted">
                {s.place}
              </figcaption>
            </figure>
          ))}
        </div>
      </Section>
    </main>
  );
}
