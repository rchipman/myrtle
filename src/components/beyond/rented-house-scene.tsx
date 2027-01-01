import type { ReactNode } from "react";
import Image from "@/components/myrtle/media-image";
import { CUTOUTS, PICTURES } from "@/lib/beyond/rented-house";

/**
 * The drawn parts of Paul's rented house (beyond-room-sample): plaster, beams,
 * doors, a table. Plain shapes in the page's own ink, a sketch and not a
 * reconstruction; the only colour is in the real objects hung among them.
 * Each drawing is 100 units high, the height of the room, so one unit is one
 * cqh. The floor meets the wall at 74.
 */
function Drawing({ wide, children }: { wide: number; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${wide} 100`}
      className="absolute inset-0 size-full overflow-visible"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {children}
    </svg>
  );
}

const LINE = "stroke-ink/45 [stroke-width:0.35]";
const WOOD = "fill-rule-strong stroke-ink/45 [stroke-width:0.35]";
const WOOD_DARK =
  "fill-[color-mix(in_srgb,var(--ink)_45%,var(--surface-sunken))] stroke-ink/45 [stroke-width:0.35] ink:fill-surface-raised";
const DARK = "fill-ink ink:fill-page ink:stroke-rule-strong [stroke-width:0.3]";

/** A real object cut out of its photo, placed in units of the room's height. */
function Hung({
  src,
  x,
  y,
  w,
  ratio,
}: {
  src: string;
  x: number;
  y: number;
  w: number;
  ratio: number;
}) {
  return (
    <span
      className="absolute block drop-shadow-lg"
      style={{
        left: `${x}cqh`,
        top: `${y}cqh`,
        width: `${w}cqh`,
        aspectRatio: ratio,
      }}
    >
      <Image src={src} alt="" fill sizes="400px" className="object-contain" />
    </span>
  );
}

/** The chain's links, one after another along a line. */
function Chain({ points }: { points: [number, number][] }) {
  return points.slice(1).map(([x, y], i) => {
    const [a, b] = points[i];
    const turn = (Math.atan2(y - b, x - a) * 180) / Math.PI;
    return (
      <ellipse
        key={i}
        cx={(a + x) / 2}
        cy={(b + y) / 2}
        rx={1.45}
        ry={i % 2 ? 0.3 : 0.8}
        transform={`rotate(${turn} ${(a + x) / 2} ${(b + y) / 2})`}
        className="stroke-ink/80 [stroke-width:0.45]"
      />
    );
  });
}

/** A slack chain from one point to another. */
const slack = (
  [x1, y1]: [number, number],
  [x2, y2]: [number, number],
  sag: number,
  links: number,
): [number, number][] =>
  Array.from({ length: links + 1 }, (_, i) => {
    const t = i / links;
    return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + sag * 4 * t * (1 - t)];
  });

/** Plaster, a painted band along the foot of the wall, beams, two windows. */
export function BackWall() {
  return (
    <>
      <div className="absolute inset-x-0 top-0 h-[74%] bg-surface-sunken" />
      <div className="absolute inset-x-0 top-[58%] h-[16%] border-t border-ink/25 bg-ink/10" />
      <div className="absolute inset-x-0 top-[74%] bottom-0 border-t border-ink/45 bg-rule-strong" />
      <div className="absolute inset-x-0 top-[74%] h-[9%] bg-linear-to-b from-ink/25 ink:from-page/70 to-transparent" />
      <div className="absolute inset-x-0 top-0 h-[22%] bg-linear-to-b from-ink/25 ink:from-page/70 to-transparent" />
      {[0.385, 0.61].map((at) => (
        <div
          key={at}
          className="absolute top-[14%] h-[26cqh] w-[17cqh] -translate-x-1/2"
          style={{ left: `${at * 100}%` }}
        >
          <svg viewBox="0 0 17 26" className="size-full" fill="none">
            <rect x="1" y="1" width="15" height="22" className={DARK} />
            {/* A lattice: small high windows were barred or shuttered. */}
            {[4.75, 8.5, 12.25].map((x) => (
              <path
                key={x}
                d={`M${x} 1V23`}
                className="stroke-rule-strong [stroke-width:0.7]"
              />
            ))}
            {[6.5, 12, 17.5].map((y) => (
              <path
                key={y}
                d={`M1 ${y}H16`}
                className="stroke-rule-strong [stroke-width:0.7]"
              />
            ))}
            <rect
              x="1"
              y="1"
              width="15"
              height="22"
              className="stroke-ink/45 [stroke-width:0.5]"
            />
            <rect x="0" y="23" width="17" height="2" className={WOOD} />
          </svg>
        </div>
      ))}
    </>
  );
}

/** Nearest the glass: a beam, a hanging lamp, jars on the floor. */
export function FrontEdge() {
  return (
    <>
      <div className="absolute inset-x-0 top-0 h-[5%] bg-ink ink:bg-page" />
      {Array.from({ length: 9 }, (_, i) => (
        <div
          key={i}
          className="absolute top-0 h-[8cqh] w-[6cqh] bg-ink ink:bg-page"
          style={{ left: `${3 + i * 12}%` }}
        />
      ))}
      <FrontThing at={0.37} wide={18}>
        <path
          d="M9 5V24M9 24L4.5 30M9 24L13.5 30"
          className="stroke-ink [stroke-width:0.5] ink:stroke-rule-strong"
        />
        <path
          d="M2 30H13.5Q17 29.6 17.5 31Q14.5 32 12 34.6H5.5Q2.5 33.6 2 30Z"
          className={DARK}
        />
      </FrontThing>
      <FrontThing at={0.612} wide={26}>
        <Jar x={8} top={70} />
        <Jar x={18} top={76} />
      </FrontThing>
      <FrontThing at={0.13} wide={20}>
        <Jar x={10} top={74} />
      </FrontThing>
    </>
  );
}

function FrontThing({
  at,
  wide,
  children,
}: {
  at: number;
  wide: number;
  children: ReactNode;
}) {
  return (
    <div
      className="absolute inset-y-0 -translate-x-1/2"
      style={{ left: `${at * 100}%`, width: `${wide}cqh` }}
    >
      <Drawing wide={wide}>{children}</Drawing>
    </div>
  );
}

/** A storage jar with two handles, standing out of the bottom of the view. */
function Jar({ x, top }: { x: number; top: number }) {
  return (
    <g transform={`translate(${x} ${top})`}>
      <path
        d="M-2.4 0H2.4V1.4H1.7V7Q6.6 10 6.2 18Q5.6 28 1.6 38H-1.6Q-5.6 28 -6.2 18Q-6.6 10 -1.7 7V1.4H-2.4Z"
        className={DARK}
      />
      <path
        d="M-1.8 2.4Q-5.4 2.6 -5 10M1.8 2.4Q5.4 2.6 5 10"
        className="stroke-ink [stroke-width:0.9] ink:stroke-rule-strong"
      />
    </g>
  );
}

/** The way out: a door swung open on a hall, with light on its floor. */
export function WayOut() {
  return (
    <Drawing wide={30}>
      <path d="M3 76V24H27V76Z" className={WOOD} />
      <path d="M6 76V27H24V76Z" className={WOOD_DARK} />
      {/* the hall: its floor, and an arch at the far end */}
      <path d="M6 76L10 66H24V76Z" className={WOOD} />
      <path
        d="M14 66V47A4 4 0 0 1 22 47V66Z"
        className="fill-surface-raised stroke-ink/45 [stroke-width:0.35] ink:fill-ink-muted"
      />
      {/* the door itself, swung into the room */}
      <path d="M6 27L-1 23V82L6 76Z" className={WOOD} />
      <path
        d="M4.6 31L0.6 29V50L4.6 49.6ZM4.6 53L0.6 53.6V76L4.6 72.6Z"
        className={LINE}
      />
      <circle
        cx="0.6"
        cy="51.8"
        r="0.9"
        className="stroke-ink/80 [stroke-width:0.45]"
      />
    </Drawing>
  );
}

/** The next room's door, shut: two leaves, a crossbar and a ring. */
export function ShutDoor() {
  return (
    <Drawing wide={34}>
      <path d="M3 76V20H31V76Z" className={WOOD} />
      <path d="M6 76V23H28V76Z" className={WOOD_DARK} />
      <path d="M17 23V76" className={LINE} />
      {[8, 19].map((x) =>
        [27, 42, 57].map((y) => (
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width="7"
            height="12"
            className={LINE}
          />
        )),
      )}
      <rect x="5" y="53.6" width="24" height="2.6" className={WOOD} />
      <circle
        cx="14.6"
        cy="50"
        r="1.5"
        className="stroke-ink [stroke-width:0.5]"
      />
      <circle
        cx="19.4"
        cy="50"
        r="1.5"
        className="stroke-ink [stroke-width:0.5]"
      />
      <path d="M1 76H33V79H1Z" className={WOOD} />
    </Drawing>
  );
}

/** The guard's relief on the wall, a bench, and a chain down to a shackle. */
export function ChainArt() {
  return (
    <>
      <Drawing wide={56}>
        {/* the bench */}
        <path d="M5 68H51V71.5H5Z" className={WOOD} />
        <path d="M9 71.5H13V82H9ZM43 71.5H47V82H43Z" className={WOOD_DARK} />
        <ellipse
          cx="28"
          cy="82.5"
          rx="24"
          ry="1.6"
          className="fill-ink/15 ink:fill-page/60"
        />
      </Drawing>
      <Hung src={CUTOUTS.relief} x={3} y={17} w={38} ratio={1608 / 1436} />
      <Hung src={CUTOUTS.shackle} x={31} y={54.6} w={16} ratio={827 / 700} />
      <Drawing wide={56}>
        <circle
          cx="51"
          cy="44"
          r="1.6"
          className="stroke-ink/80 [stroke-width:0.6]"
        />
        <Chain points={slack([51, 46], [46, 58.4], 2, 7)} />
      </Drawing>
    </>
  );
}

/** The street door standing open on the road south, and a roll of tent cloth. */
export function DoorArt() {
  const { road } = PICTURES;
  return (
    <>
      <Drawing wide={62}>
        <path d="M12 77V13H50V77Z" className={WOOD} />
      </Drawing>
      <span className="absolute top-[16cqh] left-[15cqh] block h-[61cqh] w-[32cqh] overflow-hidden">
        <Image
          src={road.src}
          alt=""
          fill
          sizes="400px"
          className="object-cover"
          style={{ objectPosition: "50% 60%" }}
        />
      </span>
      <Drawing wide={62}>
        {/* the two leaves, folded back into the room */}
        <path d="M15 16L4 11V83L15 77Z" className={WOOD_DARK} />
        <path d="M47 16L58 11V83L47 77Z" className={WOOD_DARK} />
        <path
          d="M13 19.5L6 16.5V43L13 42ZM13 46L6 47V77L13 73.5Z"
          className={LINE}
        />
        <path
          d="M49 19.5L56 16.5V43L49 42ZM49 46L56 47V77L49 73.5Z"
          className={LINE}
        />
        <path
          d="M15 16H47V77H15Z"
          className="stroke-ink/80 [stroke-width:0.5]"
        />
        {/* tent cloth, rolled and tied */}
        <ellipse
          cx="36"
          cy="82.6"
          rx="13"
          ry="1.4"
          className="fill-ink/20 ink:fill-page/60"
        />
        <path d="M26 75H46V82H26Z" className={WOOD} />
        <ellipse cx="46" cy="78.5" rx="1.8" ry="3.5" className={WOOD} />
        <path
          d="M46 76.8A0.9 1.7 0 1 1 45.9 76.8M31 75V82M40 75V82"
          className="stroke-ink/80 [stroke-width:0.45]"
        />
      </Drawing>
    </>
  );
}

/** Ammias's stone on the wall, over a table with a lamp and a scroll, and
 *  stools set out for the guests. */
export function QuestionArt() {
  return (
    <>
      <Hung src={CUTOUTS.stone} x={8} y={19} w={42} ratio={1750 / 1250} />
      <Drawing wide={58}>
        <path d="M6 62H52V65H6Z" className={WOOD} />
        <path
          d="M10 65H13L11.5 82H9ZM45 65H48L49 82H46.5Z"
          className={WOOD_DARK}
        />
        {/* an open scroll */}
        <path
          d="M24 58.6Q31 60.4 38 58.6V62H24Z"
          className="fill-surface-raised stroke-ink/80 [stroke-width:0.35] ink:fill-ink-muted"
        />
        <ellipse cx="23.4" cy="59.8" rx="1.7" ry="2.3" className={WOOD} />
        <ellipse cx="38.6" cy="59.8" rx="1.7" ry="2.3" className={WOOD} />
        {/* a clay lamp */}
        <path
          d="M11 58.6H18Q20 58.4 20.4 59.2Q18.6 60 17 62H12.5Q11 61 11 58.6Z"
          className={WOOD_DARK}
        />
        <path
          d="M20.3 58.8Q19 57 20.3 54.8Q21.6 57 20.3 58.8Z"
          className="fill-surface-raised stroke-ink/45 [stroke-width:0.25] ink:fill-ink"
        />
        {/* stools */}
        {[17, 29, 41].map((x) => (
          <g key={x}>
            <ellipse
              cx={x}
              cy="85.5"
              rx="5.6"
              ry="0.9"
              className="fill-ink/20 ink:fill-page/60"
            />
            <path
              d={`M${x - 4.6} 76H${x + 4.6}V78H${x - 4.6}Z`}
              className={WOOD}
            />
            <path
              d={`M${x - 3.8} 78L${x + 2.8} 85.4M${x + 3.8} 78L${x - 2.8} 85.4`}
              className="stroke-ink/80 [stroke-width:0.8]"
            />
          </g>
        ))}
      </Drawing>
    </>
  );
}
