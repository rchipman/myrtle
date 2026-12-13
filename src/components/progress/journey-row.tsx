"use client";
/**
 * The My Journey row's pieces (Rob, 2026-12-12; the mock is
 * /design/journey-rethink): one column of three fans (decks, book covers,
 * passports), each item wearing the same progress bar, the latest on top,
 * and the popover each opens.
 */
import { FoilSheen } from "./foil-sheen";
import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type SVGProps,
} from "react";
import Link from "@/components/myrtle/link";
import { PlainCover } from "@/components/passport/flip-passport";
import type { SealTier } from "@/components/passport/awards";
import { CardBack } from "@/components/myrtle/card-back";
import { EraMark } from "@/components/myrtle/era-marks";
import type { PopInfo } from "@/components/progress/progress-pop";
import { bibleHref } from "@/lib/bible/bible-href";
import type { CardBackView } from "@/lib/content/card-back";
import { cn } from "@/lib/cn";
import { pathHref } from "@/lib/path-href";
import { spineArt } from "@/lib/spine-sketch";
import type { EraId } from "@/lib/story";

/** What a book cover needs: its name, its kind of book, and its era. */
export type CoverBook = {
  osis: string;
  name: string;
  era?: EraId;
  genre?: string;
};

/** One column of the row, as on My Journey (journey-view Glance). */
export function Glance({
  items = [],
  art,
  value,
  label,
  sub,
  now,
  href,
}: {
  /** The column's own page: the number and its label open it. */
  href?: string;
  items?: ReactNode[];
  /** The one in progress: what, then how far. */
  now?: [string, string, string];
  /** In place of the fan: its own picture, unfaded. */
  art?: ReactNode;
  value: number;
  label: string;
  sub?: string;
}) {
  const order = [1, 0, 2].filter((i) => i < items.length);
  const mid = (order.length - 1) / 2;
  return (
    <li className="flex flex-col items-center text-center">
      <span className="relative block h-36 w-full overflow-x-clip sm:h-52">
        <span className="absolute inset-x-0 top-2 flex origin-top scale-[0.62] justify-center sm:scale-100">
          {art}
          {order.map((i, k) => {
            const d = k - mid;
            return (
              <span
                key={i}
                className="absolute top-0 hover:z-20! has-[[aria-expanded=true]]:z-20!"
                style={{
                  transform: `translateX(${d * 34}px) translateY(${Math.abs(d) * 8}px) rotate(${d * 9}deg)`,
                  zIndex: 10 - i,
                }}
              >
                {items[i]}
              </span>
            );
          })}
        </span>
      </span>
      <Count
        href={href}
        className="group relative -mt-7 flex flex-col items-center rounded-md sm:-mt-9 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <span className="block font-reading text-4xl leading-none tabular-nums sm:text-5xl">
          {value}
        </span>
        <span className="mt-1.5 block font-ui text-sm text-ink-muted group-hover:text-ink">
          {label}
        </span>
        {sub && (
          <span className="mt-0.5 block font-ui text-xs text-ink-muted">
            {sub}
          </span>
        )}
      </Count>
      {now && (
        <span className="mt-2.5 block max-w-full border-t border-rule px-1 pt-2 font-ui text-xs leading-snug">
          <span className="block font-medium text-ink">
            {/* the verb only where there's room; the label above says it */}
            <span className="hidden sm:inline">{now[0]} </span>
            {now[1]}
          </span>
          <span className="block text-ink-muted tabular-nums">{now[2]}</span>
        </span>
      )}
    </li>
  );
}

/** The column's number: a link to its page when it has one. */
function Count({
  href,
  className,
  children,
}: {
  href?: string;
  className: string;
  children: ReactNode;
}) {
  return href ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <span className={className}>{children}</span>
  );
}

export const GILT = "#e9c86a";

/** A plain iron bookend, for the current book to lean on before there is anything else. */
/** A book's leather, from its spine's binding so the cover and the shelf agree: light, body and shade. */
export const COVER_TONE: Record<string, [string, string, string]> = {
  "dark-1": ["#4b3b2d", "#32261c", "#1d1510"],
  "dark-2": ["#7d3527", "#5a221a", "#38140e"],
  "dark-3": ["#5b5739", "#413e28", "#282618"],
};
export const COVER_FOIL = "#cfae62";
/**
 * A finished book's metal, by what it has won (Rob, 2026-12-12): a soft pewter
 * for the Explorer stamp, bronze and bright silver for those seals, and gold
 * only for the gold seal. [foil, page-edge light, page-edge dark, glow]
 */
const METAL: Record<BookWon, [string, string, string, string]> = {
  stamp: ["#c9ced1", "#e6e9eb", "#9da3a8", "rgba(201,206,209,.25)"],
  bronze: ["#e3b075", "#f0cd9f", "#a8743f", "rgba(227,176,117,.35)"],
  silver: ["#e6eaed", "#f6f8f9", "#aab1b7", "rgba(230,234,237,.35)"],
  gold: [GILT, "#f3d98a", "#c9a24a", "rgba(233,200,106,.35)"],
};
const ORDINAL = ["", "first", "second", "third"];

/**
 * What a cover says: small words over the name, and now and then under it,
 * by the kind of book ("the book of", "the prophet", "a letter to the").
 */
export function coverTitle(
  name: string,
  genre?: string,
): { above?: string; big: string; below?: string } {
  const m = name.match(/^([123]) (.+)$/);
  const nth = m ? ORDINAL[Number(m[1])] : undefined;
  const big = m ? m[2] : name;
  switch (genre) {
    case "gospels-acts":
      return big === "Acts"
        ? { above: "the", big, below: "of the apostles" }
        : { above: "the gospel of", big };
    case "letters":
      if (["James", "Peter", "John", "Jude"].includes(big))
        return { above: nth ? `the ${nth} letter of` : "a letter from", big };
      if (["Timothy", "Titus", "Philemon"].includes(big))
        return { above: nth ? `the ${nth} letter to` : "a letter to", big };
      return {
        above: nth ? `the ${nth} letter to the` : "a letter to the",
        big,
      };
    case "apocalypse":
      return { above: "the", big, below: "to John" };
    case "prophets":
      return big === "Lamentations"
        ? { above: "the", big }
        : { above: "the prophet", big };
    case "wisdom":
      return ["Psalms", "Proverbs", "Song of Songs"].includes(big)
        ? { above: "the", big }
        : { above: "the book of", big };
    default:
      return { above: nth ? `the ${nth} book of` : "the book of", big };
  }
}

/** Each kind of book has its own framing, tooled on the board in foil. */
export function CoverFrame({
  genre,
  w,
  h,
  ink,
}: {
  genre?: string;
  w: number;
  h: number;
  ink: string;
}) {
  const x0 = 14;
  const x1 = w - 7;
  const y0 = 7;
  const y1 = h - 7;
  const mx = (x0 + x1) / 2;
  const line = { fill: "none", stroke: ink, strokeWidth: 0.8 };
  const fine = { ...line, strokeWidth: 0.5, opacity: 0.7 };
  const diamond = (x: number, y: number, r = 3) => (
    <path
      key={`${x}-${y}`}
      d={`M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`}
      fill={ink}
    />
  );
  const box = (i: number, style: SVGProps<SVGRectElement> = line) => (
    <rect
      x={x0 + i}
      y={y0 + i}
      width={x1 - x0 - 2 * i}
      height={y1 - y0 - 2 * i}
      {...style}
    />
  );
  switch (genre) {
    /* Law: a double rule, the plainest and oldest */
    case "law":
      return (
        <>
          {box(0)}
          {box(3.5, fine)}
        </>
      );
    /* History: a rule with a diamond set at each corner */
    case "history":
      return (
        <>
          {box(2)}
          {[
            [x0 + 2, y0 + 2],
            [x1 - 2, y0 + 2],
            [x0 + 2, y1 - 2],
            [x1 - 2, y1 - 2],
          ].map(([x, y]) => diamond(x, y, 3.5))}
        </>
      );
    /* Wisdom: an arched window */
    case "wisdom": {
      const r = (x1 - x0) / 2;
      const arch = (i: number) =>
        `M${x0 + i} ${y1 - i}V${y0 + r}A${r - i} ${r - i} 0 0 1 ${x1 - i} ${y0 + r}V${y1 - i}Z`;
      return (
        <>
          <path d={arch(0)} {...line} />
          <path d={arch(3.5)} {...fine} />
        </>
      );
    }
    /* Prophets: bands across the top and foot, no sides */
    case "prophets":
      return (
        <>
          {[y0 + 4, y1 - 4].map((y) => (
            <g key={y}>
              <line x1={x0} x2={x1} y1={y - 2.5} y2={y - 2.5} {...line} />
              <line x1={x0} x2={x1} y1={y + 2.5} y2={y + 2.5} {...line} />
              {diamond(mx, y, 2.2)}
            </g>
          ))}
        </>
      );
    /* Gospels and Acts: a panel with its corners cut in */
    case "gospels-acts": {
      const c = 7;
      const cut = (i: number) =>
        `M${x0 + c} ${y0 + i}H${x1 - c}A${c - i} ${c - i} 0 0 0 ${x1 - i} ${y0 + c}V${y1 - c}A${c - i} ${c - i} 0 0 0 ${x1 - c} ${y1 - i}H${x0 + c}A${c - i} ${c - i} 0 0 0 ${x0 + i} ${y1 - c}V${y0 + c}A${c - i} ${c - i} 0 0 0 ${x0 + c} ${y0 + i}Z`;
      return (
        <>
          <path d={cut(0)} {...line} />
          <path d={cut(2.5)} {...fine} />
        </>
      );
    }
    /* Letters: a stitched edge, as a folded sheet sewn in */
    case "letters":
      return (
        <>
          {box(1, { ...line, strokeDasharray: "2.5 2" })}
          {box(4.5, fine)}
        </>
      );
    /* Revelation: a rule with rays from each corner */
    default:
      return (
        <>
          {box(3)}
          {[
            [x0 + 3, y0 + 3, -1, -1],
            [x1 - 3, y0 + 3, 1, -1],
            [x0 + 3, y1 - 3, -1, 1],
            [x1 - 3, y1 - 3, 1, 1],
          ].map(([x, y, sx, sy]) =>
            [0, 1, 2].map((k) => {
              const a = (Math.PI / 2) * (k / 2);
              return (
                <line
                  key={`${x}-${y}-${k}`}
                  x1={x}
                  y1={y}
                  x2={x + sx * 4 * Math.cos(a)}
                  y2={y + sy * 4 * Math.sin(a)}
                  {...line}
                />
              );
            }),
          )}
        </>
      );
  }
}

/**
 * A cover's name, measured once its letters are set: as large as fits the
 * room inside the framing, and below the floor set in narrower letters rather
 * than tinier ones. Three words or more go one to a line.
 */
export function FitTitle({
  text,
  room,
  max,
  floor,
}: {
  text: string;
  room: number;
  max: number;
  floor: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState<{ size: number; squeeze: number }>({
    size: max,
    squeeze: 1,
  });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      /* the widest line, scaled to what it would be at the largest size
         (scrollWidth ignores the squeeze, and widths grow with the size) */
      const now = parseFloat(getComputedStyle(el).fontSize);
      const lines = [...el.children] as HTMLElement[];
      const wide = (Math.max(...lines.map((l) => l.scrollWidth)) * max) / now;
      const size = Math.min(max, (max * room) / wide);
      const squeeze = size < floor ? Math.max(0.72, size / floor) : 1;
      setFit({ size: size / squeeze, squeeze });
    };
    measure();
    document.fonts?.ready.then(measure);
  }, [text, room, max, floor]);
  const lines = text.split(" ").length > 2 ? text.split(" ") : [text];
  return (
    <span
      ref={ref}
      data-cover-title
      className="mt-1 flex flex-col items-center uppercase"
      style={{
        fontSize: fit.size,
        letterSpacing: "0.05em",
        lineHeight: 1.1,
        transform: fit.squeeze < 1 ? `scaleX(${fit.squeeze})` : undefined,
      }}
    >
      {lines.map((l) => (
        <span key={l} className="block whitespace-nowrap">
          {l}
        </span>
      ))}
    </span>
  );
}

/**
 * A book's front cover for the fan (Rob, 2026-12-12: "make book covers for
 * all the books similar to the passports", inspired by them, not the same).
 * A hardback, not a passport: a hinge down the left, the name in foil with
 * small words by the kind of book, a framing by the kind of book, the book's
 * era mark (its deck's), and its page edges. Being read, its ribbon hangs out
 * below; finished, the edges and foil turn gilt; not begun, dim.
 */
export function BookCover({
  s,
  read,
  of,
  width = 112,
  ribbon = true,
  won: awarded,
  reflected,
  pop,
  bare,
}: {
  /** Explorer plus: read and reflected on, a small diamond inside the open one (Rob, 2026-12-13). */
  reflected?: boolean;
  /** No bar or diamonds at all: a celebration takes the old bar off before it draws the new award in (Rob, 2026-12-12). */
  bare?: boolean;
  s: CoverBook;
  read: number;
  of: number;
  width?: number;
  /** In a fan only the top book wears its ribbon (Rob, 2026-12-12). */
  ribbon?: boolean;
  /** Once won: the bar carries diamonds for it; the stamp or seal itself is inside the cover. */
  won?: BookWon;
  /** Set the diamonds in one by one, for a celebration (needs DIAMOND_KEYFRAMES on the page). */
  pop?: boolean;
}) {
  const h = Math.round(width * 1.38);
  const u = width / 112;
  const done = read >= of;
  const begun = read > 0;
  /* only a finished book shows what it won */
  const won = done ? awarded : undefined;
  const tone = COVER_TONE[spineArt(s.osis, true)] ?? COVER_TONE["dark-1"];
  /* finished in the metal of what it has won */
  const metal = done ? METAL[won ?? "stamp"] : null;
  const foil = metal ? metal[0] : COVER_FOIL;
  const title = coverTitle(s.name, s.genre);
  /* the title keeps a clear margin inside the framing, as a real binder would */
  const room = width - 46 * u;
  const small = (text: string) =>
    text.length > 16 ? (
      /* a long phrase breaks after its "first" or "second", as a binder would set it */
      <span
        className="block italic leading-[1.15] whitespace-pre-line"
        style={{ fontSize: 7.5 * u, opacity: 0.9 }}
      >
        {text.replace(/^(the (?:first|second|third)) /, "$1\n")}
      </span>
    ) : (
      <span
        className="flex items-center gap-1 italic"
        style={{ fontSize: 7.5 * u, opacity: 0.9 }}
      >
        <span className="h-px w-2 bg-current opacity-60" />
        {text}
        <span className="h-px w-2 bg-current opacity-60" />
      </span>
    );
  return (
    <span
      className={cn(
        "relative block",
        !begun && "grayscale-[.6] contrast-[.55] brightness-[1.2]",
      )}
      style={{ width: width + 3, height: h + 3 }}
    >
      {/* the page block behind the boards: plain paper, gilt once finished */}
      <span
        aria-hidden
        className="absolute top-[3px] right-0 bottom-0 left-[6px] rounded-[1px_3px_3px_1px]"
        style={{
          background: metal
            ? `repeating-linear-gradient(0deg, ${metal[1]} 0 1px, ${metal[2]} 1px 2px)`
            : `repeating-linear-gradient(0deg, #f1e8d2 0 1px, #d9ccae 1px 2px)`,
          boxShadow: "0 3px 8px rgba(40,30,10,.28)",
        }}
      />
      {/* the ribbon, while being read */}
      {ribbon && begun && !done && (
        <span
          aria-hidden
          className="absolute -bottom-3 left-[62%] block w-[7px] bg-[#9e2a26]"
          style={{
            top: h - 6,
            clipPath: "polygon(0 0,100% 0,100% 100%,50% 78%,0 100%)",
          }}
        />
      )}
      {/* the front board */}
      <span
        className="absolute top-0 left-0 block overflow-hidden rounded-[2px_4px_4px_2px]"
        style={{
          width,
          height: h,
          background: `radial-gradient(130% 90% at 35% 18%, ${tone[0]} 0%, ${tone[1]} 55%, ${tone[2]} 100%)`,
          boxShadow:
            "inset 0 0 0 1px rgba(0,0,0,.3), inset 0 0 16px rgba(0,0,0,.35)",
        }}
      >
        {/* the hinge: a groove where the board meets the spine */}
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-[9px]"
          style={{
            background:
              "linear-gradient(90deg, rgba(0,0,0,.35), rgba(0,0,0,.1) 70%, rgba(255,255,255,.08))",
            boxShadow: "1px 0 0 rgba(0,0,0,.35)",
          }}
        />
        <svg
          aria-hidden
          className="absolute inset-0"
          width={width}
          height={h}
          viewBox={`0 0 ${width} ${h}`}
        >
          <CoverFrame
            genre={s.genre}
            w={width}
            h={h}
            ink={`${foil}${done ? "cc" : "8c"}`}
          />
        </svg>
        <span
          className="absolute inset-y-0 right-[7px] left-[14px] flex flex-col items-center text-center leading-none"
          style={{
            color: foil,
            fontFamily: "var(--font-im-fell), Georgia, serif",
            textShadow: metal ? `0 0 6px ${metal[3]}` : undefined,
            paddingTop: (s.genre === "wisdom" ? 34 : 24) * u,
          }}
        >
          {title.above && small(title.above)}
          <FitTitle text={title.big} room={room} max={14 * u} floor={9.5 * u} />
          {title.below && <span className="mt-1">{small(title.below)}</span>}
          {/* how far through, once begun (full when finished): the passports' bar, in foil */}
          {begun && !bare && !(pop && won) && (
            <span
              aria-hidden
              className="absolute left-1/2 block -translate-x-1/2 overflow-hidden rounded-full"
              style={{
                /* centred in the framing (the column runs frame edge to frame edge), as the title and mark are */
                /* a finished book's full bar is set finer, about the same middle (Rob, 2026-12-12) */
                top: (BAR.top + (done ? (BAR.height - FULL_BAR) / 2 : 0)) * u,
                width: BAR.width * u,
                height: (done ? FULL_BAR : BAR.height) * u,
                background: `${foil}33`,
                /* the bar breaks for the diamonds, as the finished spines' rule does */
                ...(won && {
                  maskImage: barMask(won, u),
                }),
              }}
            >
              <span
                className="block h-full rounded-full"
                style={{
                  width: `${Math.min(1, read / of) * 100}%`,
                  background: foil,
                }}
              />
            </span>
          )}
          {won && !bare && (
            <svg
              aria-hidden
              className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 overflow-visible"
              style={{ top: (BAR.top + BAR.height / 2) * u }}
              width={BAR.width * u}
              height={14 * u}
              viewBox={`${-BAR.width / 2} -7 ${BAR.width} 14`}
            >
              {pop ? (
                <DrawnBar won={won} ink={foil} reflected={reflected} />
              ) : (
                <WonDiamonds won={won} ink={foil} reflected={reflected} />
              )}
            </svg>
          )}
          {/* the era mark, well inside the framing */}
          {s.era && (
            <svg
              aria-hidden
              viewBox="-26 -26 52 52"
              width={width * 0.27}
              height={width * 0.27}
              className="mt-auto"
              style={{
                ["--mark" as string]: foil,
                marginBottom: (s.genre === "prophets" ? 34 : 30) * u,
              }}
            >
              <EraMark era={s.era} />
            </svg>
          )}
        </span>
        {done && won === "gold" && <FoilSheen radius="2px 4px 4px 2px" />}
      </span>
    </span>
  );
}

/** What a finished book has won: the Explorer stamp, or a Scholar seal's tier. */
export type BookWon = "stamp" | SealTier;

/* the diamonds on a won book's bar (Rob, 2026-12-12), square and sharp, in cover units
   about the bar's middle, with the bar showing between them: [x, half diagonal, filled] */
const DIAMONDS: Record<BookWon, Array<[number, number, boolean]>> = {
  stamp: [[0, 4.2, false]],
  bronze: [[0, 4.2, true]],
  silver: [
    [-9, 4.2, true],
    [9, 4.2, true],
  ],
  gold: [
    [-14.5, 3.2, true],
    [0, 5.4, true],
    [14.5, 3.2, true],
  ],
};
/** The bar's break either side of a diamond. */
const CLEAR = 1.8;

/** The keyframes BookCover's pop uses, for a page to include once. */
export const DIAMOND_KEYFRAMES = `@keyframes diamond-draw {
  from { stroke-dashoffset: 1 }
  to { stroke-dashoffset: 0 }
}
@keyframes diamond-fill {
  from { fill-opacity: 0 }
  to { fill-opacity: 1 }
}`;

/** A mask that breaks the bar around each diamond, u to the cover unit. */
function barMask(won: BookWon, u: number) {
  const at = (x: number) => `calc(50% + ${x * u}px)`;
  const stops = DIAMONDS[won].flatMap(([x, r]) => [
    `#000 0 ${at(x - r - CLEAR)}`,
    `transparent 0 ${at(x + r + CLEAR)}`,
  ]);
  return `linear-gradient(90deg, ${stops.join(", ")}, #000 0)`;
}

/** Explorer plus: the small solid diamond inside the open one. */
const INNER_R = 1.8;
const inner = (ink: string, style?: React.CSSProperties) => (
  <path
    key="inner"
    d={`M0 ${-INNER_R}L${INNER_R} 0L0 ${INNER_R}L${-INNER_R} 0Z`}
    fill={ink}
    style={style}
  />
);

function WonDiamonds({
  won,
  ink,
  reflected,
}: {
  won: BookWon;
  ink: string;
  reflected?: boolean;
}) {
  return [
    ...DIAMONDS[won].map(([x, r, filled]) => (
      <path
        key={x}
        d={`M${x} ${-r}L${x + r} 0L${x} ${r}L${x - r} 0Z`}
        fill={filled ? ink : "none"}
        stroke={filled ? "none" : ink}
        strokeWidth={1.1}
        strokeLinejoin="miter"
      />
    )),
    won === "stamp" && reflected ? inner(ink) : null,
  ];
}

/* a celebration's bar, drawn as by two pens from the ends in toward the middle:
   the bar up to a diamond, the diamond itself from its outer point to its inner
   one, then the bar on; a middle diamond is met by both pens; a solid diamond
   fills once drawn (Rob, 2026-12-12) */
const PEN_START = 0.2;
const PEN_TIME = 1.9;
/** When the pens are at x (0 at the ends, half the bar at the middle): slow to start and to arrive. */
function penAt(x: number) {
  const f = Math.min(1, Math.max(0, x / (BAR.width / 2)));
  return PEN_START + (PEN_TIME * Math.acos(1 - 2 * f)) / Math.PI;
}

function DrawnBar({
  won,
  ink,
  reflected,
}: {
  won: BookWon;
  ink: string;
  reflected?: boolean;
}) {
  const half = BAR.width / 2;
  const marks: ReactNode[] = [];
  /* each stroke from a to b, in distance from the pen's end */
  const draw = (key: string, d: string, a: number, b: number, w: number) =>
    marks.push(
      <path
        key={key}
        d={d}
        fill="none"
        stroke={ink}
        strokeWidth={w}
        strokeLinejoin="miter"
        pathLength={1}
        strokeDasharray={1}
        style={{
          animation: `diamond-draw ${penAt(b) - penAt(a)}s linear ${penAt(a)}s both`,
        }}
      />,
    );
  for (const side of [-1, 1]) {
    /* this pen's diamonds, from the end in; a middle one it draws half of */
    const ds = DIAMONDS[won]
      .filter(([x]) => (side < 0 ? x <= 0 : x >= 0))
      .sort((p, q) => side * (q[0] - p[0]));
    let at = 0;
    const X = (dist: number) => side * (half - dist);
    for (const [x, r, filled] of ds) {
      const out = half - Math.abs(x) - r;
      draw(
        `b${side}${x}`,
        `M${X(at)} 0H${X(out - CLEAR)}`,
        at,
        out - CLEAR,
        FULL_BAR,
      );
      const inner = x === 0 ? 0 : x + side * -r;
      const end = x === 0 ? half : out + 2 * r;
      for (const y of [-r, r])
        draw(
          `d${side}${x}${y}`,
          `M${X(out)} 0L${x} ${y}${x === 0 ? "" : `L${inner} 0`}`,
          out,
          end,
          filled ? 0.6 : 1.1,
        );
      if (filled && (x !== 0 || side > 0))
        marks.push(
          <path
            key={`f${side}${x}`}
            d={`M${x} ${-r}L${x + r} 0L${x} ${r}L${x - r} 0Z`}
            fill={ink}
            style={{
              animation: `diamond-fill .6s ease-out ${penAt(end) - 0.1}s both`,
            }}
          />,
        );
      at = end + CLEAR;
    }
    if (at < half) draw(`b${side}end`, `M${X(at)} 0H0`, at, half, FULL_BAR);
  }
  if (won === "stamp" && reflected)
    marks.push(
      inner(ink, {
        animation: `diamond-fill .6s ease-out ${penAt(BAR.width / 2)}s both`,
      }),
    );
  return marks;
}

/** Each book and path on the row, for its popover (page.tsx). */
export type PopBook = {
  osis: string;
  id?: string;
  name: string;
  chapters: number;
  ideas: Array<{ id: string; title: string }>;
};
export type PopPath = {
  id: string;
  title: string;
  stops: Array<{ id: string; title: string }>;
};

/** A book's popover: chapters and cards, and where to pick up. */
export function bookPop(
  b: PopBook,
  chapters: number,
  cards: number,
  kind: string,
): PopInfo {
  const done = chapters >= b.chapters;
  const meters = [{ label: "Chapters read", n: chapters, of: b.chapters }];
  if (b.ideas.length)
    meters.push({ label: "Cards collected", n: cards, of: b.ideas.length });
  if (kind === "Deck") meters.reverse();
  const nextIdea = b.id && cards < b.ideas.length ? b.ideas[cards] : undefined;
  const jumps: PopInfo["jumps"] = [];
  if (nextIdea)
    jumps.push({
      href: `/read/${b.id}/${nextIdea.id}`,
      label: `${cards ? "Next card" : "First card"}: ${nextIdea.title}`,
    });
  jumps.push(
    done
      ? { href: bibleHref(b.osis, 1), label: `Read again: ${b.name} 1` }
      : {
          href: bibleHref(b.osis, chapters + 1),
          label: `${chapters ? "Next chapter" : "Start reading"}: ${b.name} ${chapters + 1}`,
        },
  );
  if (kind === "Deck") jumps.reverse();
  const all = done && cards >= b.ideas.length;
  return {
    title: b.name,
    kind,
    meters,
    jumps,
    note: all
      ? "Read through, every card collected."
      : !chapters && !cards
        ? "Not started yet."
        : undefined,
  };
}

/** A passport's popover: stamps, and the next stop. */
export function pathPop(p: PopPath, stamps: number): PopInfo {
  const next = p.stops[stamps];
  return {
    title: p.title,
    kind: "Passport",
    meters: [{ label: "Stamps", n: stamps, of: p.stops.length }],
    note: next
      ? stamps
        ? undefined
        : "Not started yet."
      : "Every stop stamped.",
    jumps: next
      ? [
          {
            href: `/path/${next.id}`,
            label: `${stamps ? "Next stop" : "Start"}: ${next.title}`,
          },
        ]
      : [{ href: pathHref(p.id), label: "Walk it again" }],
  };
}

/** The progress bar every fan item wears (deck, book, passport), in px at
    the fan's width of 112: the same size and height on all three. */
export const BAR = { top: 132, width: 56, height: 4 };
/** A finished book's bar, finer than one being read. */
const FULL_BAR = 2.4;

/**
 * The fan's progress bar over a passport or a deck (Rob, 2026-12-12): once
 * won, finer and in the metal of what was won, broken by its diamonds, as on
 * the books.
 */
export function ShelfBar({
  share,
  won,
  track,
  ring,
  pop,
}: {
  share: number;
  won?: BookWon;
  /** Draw the bar and its diamonds in, for a celebration (needs DIAMOND_KEYFRAMES on the page). */
  pop?: boolean;
  /** Under the foil. */
  track?: string;
  /** A dark edge, to read over a painting. */
  ring?: string;
}) {
  const foil = won ? METAL[won][0] : COVER_FOIL;
  return (
    <>
      {/* drawn in by the pens instead, when celebrated */}
      <span
        hidden={!!(pop && won)}
        aria-hidden
        className="absolute left-1/2 block -translate-x-1/2 overflow-hidden rounded-full"
        style={{
          top: BAR.top + (won ? (BAR.height - FULL_BAR) / 2 : 0),
          width: BAR.width,
          height: won ? FULL_BAR : BAR.height,
          background: track ?? `${foil}33`,
          boxShadow: ring ? `0 0 0 1.5px ${ring}` : undefined,
          ...(won && { maskImage: barMask(won, 1) }),
        }}
      >
        <span
          className="block h-full rounded-full"
          style={{
            width: `${Math.min(1, share) * 100}%`,
            background: foil,
          }}
        />
      </span>
      {won && (
        <svg
          aria-hidden
          className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 overflow-visible"
          style={{
            top: BAR.top + BAR.height / 2,
            filter: ring ? `drop-shadow(0 0 1px ${ring})` : undefined,
          }}
          width={BAR.width}
          height={14}
          viewBox={`${-BAR.width / 2} -7 ${BAR.width} 14`}
        >
          {pop ? (
            <DrawnBar won={won} ink={foil} />
          ) : (
            <WonDiamonds won={won} ink={foil} />
          )}
        </svg>
      )}
    </>
  );
}

/** A passport cover, the hub shelf's, at the fan's card width. */
export function PassportCard({
  id,
  title,
  share,
  won,
  pop,
  width: w = 112,
  bare,
}: {
  /** No bar or diamonds at all: a celebration takes the old bar off before it draws the new award in (Rob, 2026-12-12). */
  bare?: boolean;
  id: string;
  title: string;
  share: number;
  /** Draw its bar in, for a celebration. */
  pop?: boolean;
  width?: number;
  /** Once walked: every step stamped (the Explorer stamp), or the path test passed (a seal's tier). */
  won?: BookWon;
}) {
  const done = share >= 1 && !!won;
  return (
    <span
      className={cn(
        "relative block overflow-hidden rounded-[1px_3px_3px_1px] shadow-[0_3px_8px_rgba(40,30,10,.28)]",
        share === 0 && "grayscale-[.6] contrast-[.55] brightness-[1.2]",
      )}
      style={{ width: w, height: (w * 370) / 260 }}
    >
      <span
        className="block origin-top-left"
        style={{ transform: `scale(${w / 260})` }}
      >
        <PlainCover
          title={title}
          look={id}
          fraction={share}
          foil={done ? METAL[won][0] : undefined}
          noBar
        />
      </span>
      {share > 0 && !bare && (
        <span
          className="absolute top-0 left-0 origin-top-left"
          style={{
            width: 112,
            height: `${(112 / w) * 100}%`,
            transform: `scale(${w / 112})`,
          }}
        >
          <ShelfBar share={share} won={done ? won : undefined} pop={pop} />
        </span>
      )}
      {done && won === "gold" && <FoilSheen radius="1px 3px 3px 1px" />}
    </span>
  );
}

/** A deck's back for the fan, with how many of its cards are collected. */
export function DeckCard({
  back,
  has,
  all,
  won,
  pop,
  width = 112,
  bare,
}: {
  /** No bar or diamonds at all: a celebration takes the old bar off before it draws the new award in (Rob, 2026-12-12). */
  bare?: boolean;
  back: CardBackView;
  has: number;
  all: number;
  /**
   * Once every card is collected (Rob, 2026-12-12): gold when every card's
   * questions were answered, the open diamond ("stamp") with even one
   * Explorer card in it.
   */
  won?: BookWon;
  /** Draw its bar in, for a celebration. */
  pop?: boolean;
  width?: number;
}) {
  const done = has >= all && !!won;
  return (
    <span
      className={cn(
        "relative block overflow-hidden rounded-[6px]",
        has > 0 && has < all && "contrast-[.8] brightness-[1.08]",
        has === 0 && "grayscale-[.6] contrast-[.55] brightness-[1.2]",
      )}
    >
      <CardBack back={back} width={width} simple className="border-0" />
      {/* how far through, as on the books and passports */}
      {has > 0 && !bare && (
        <span
          className="absolute top-0 left-0 origin-top-left"
          style={{
            width: 112,
            height: `${(112 / width) * 100}%`,
            transform: `scale(${width / 112})`,
          }}
        >
          <ShelfBar
            share={has / all}
            won={done ? won : undefined}
            pop={pop}
            /* dark under the foil, to read over the painting */
            track="#1d1510b3"
            ring="#1d151066"
          />
        </span>
      )}
      {done && won === "gold" && <FoilSheen radius="6px" />}
    </span>
  );
}

/**
 * A collected card's corner mark (Rob, 2026-12-12): a gold diamond once its
 * questions are all answered right, an open one for an Explorer card taken
 * without them. Answering later fills it in.
 */
export function CardMark({ scholar }: { scholar: boolean }) {
  return (
    <svg
      aria-label={scholar ? "Answered" : "Explorer card"}
      className="absolute top-1.5 right-1.5 drop-shadow-[0_0_1px_rgba(40,30,10,.5)]"
      width={12}
      height={12}
      viewBox="-6 -6 12 12"
    >
      <path
        d="M0 -4.6 L4.6 0 L0 4.6 L-4.6 0 Z"
        fill={scholar ? GILT : "none"}
        stroke={scholar ? "#c9a24a" : "#9da3a8"}
        strokeWidth={scholar ? 0.8 : 1.3}
      />
    </svg>
  );
}

/**
 * A book at list size: just its cover's era emblem in foil, on a round of its
 * own leather, the size of the medallions beside it. A whole cover can't be
 * read this small (Rob, 2026-12-13).
 */
export function BookEmblem({ s, size = 32 }: { s: CoverBook; size?: number }) {
  const tone = COVER_TONE[spineArt(s.osis, true)] ?? COVER_TONE["dark-1"];
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(120% 120% at 35% 25%, ${tone[0]} 0%, ${tone[1]} 55%, ${tone[2]} 100%)`,
        boxShadow: `inset 0 0 0 1.5px ${COVER_FOIL}66, 0 1px 2px rgba(40,30,10,.25)`,
      }}
    >
      {s.era && (
        <svg
          viewBox="-26 -26 52 52"
          width={size * 0.6}
          height={size * 0.6}
          style={{ ["--mark" as string]: COVER_FOIL }}
        >
          <EraMark era={s.era} />
        </svg>
      )}
    </span>
  );
}
