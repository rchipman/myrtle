import type { ReactNode } from "react";
import type { EraId } from "@/lib/story";

/**
 * One mark per era for the card back's diamond (Rob, 2026-12-10: "maybe we do
 * a different center piece per era?"). All line drawings in one weight, in
 * `--mark` (gilt on smoked glass, deep brown on frost), viewBox -26 -26 52 52.
 * Each era also gets its own frame line: solid, dashed, dotted, double or a
 * twin rule. Mock: /tfl/mocks/path-card.
 */
export type FrameStyle = "solid" | "dashed" | "dotted" | "double" | "twin";

const LINE = {
  fill: "none",
  stroke: "var(--mark)",
  strokeWidth: 2.2,
  strokeLinejoin: "round" as const,
  strokeLinecap: "round" as const,
};
const DOT = { fill: "var(--mark)", stroke: "none" };

const star = (cx: number, cy: number, r: number) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    return `${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`;
  });
  return `M${pts.join(" L")} Z`;
};

const MARKS: Record<
  EraId,
  { label: string; frame: FrameStyle; draw: ReactNode }
> = {
  creation: {
    label: "The sun: let there be light",
    frame: "solid",
    draw: (
      <g {...LINE}>
        <circle r={8} />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((r) => (
          <line
            key={r}
            y1={-13}
            y2={r % 90 ? -18 : -21}
            transform={`rotate(${r})`}
          />
        ))}
      </g>
    ),
  },
  patriarchs: {
    label: "A tent under a star",
    frame: "dashed",
    draw: (
      <g {...LINE}>
        <path d="M-15 10 L0 -10 L15 10" />
        <path d="M-19 10 H19" />
        <path d="M-4 10 L0 1 L4 10" />
        <path d={star(0, -18.5, 5)} />
      </g>
    ),
  },
  exodus: {
    label: "The two tablets of the law",
    frame: "double",
    draw: (
      <g {...LINE}>
        <path d="M-19 19 V-9 A8.5 8.5 0 0 1 -2 -9 V19 Z" />
        <path d="M2 19 V-9 A8.5 8.5 0 0 1 19 -9 V19 Z" />
        {[-4, 3, 10].map((y) => (
          <g key={y} strokeWidth={1.6}>
            <line x1={-15} x2={-6} y1={y} y2={y} />
            <line x1={6} x2={15} y1={y} y2={y} />
          </g>
        ))}
      </g>
    ),
  },
  "conquest-judges": {
    label: "A ram's horn trumpet",
    frame: "dotted",
    draw: (
      <g {...LINE}>
        <path d="M-21 6 C -9 9, 6 6, 13 -13" />
        <path d="M-21 12 C -4 16, 14 10, 21 -9" />
        <path d="M13 -13 L21 -9" />
        <path d="M-21 6 V12" />
        <path
          d="M-12 8 L-11.5 14 M-3 7.5 L-1.5 13.5 M5 4.5 L7.5 10"
          strokeWidth={1.4}
        />
      </g>
    ),
  },
  kingdom: {
    label: "A crown",
    frame: "double",
    draw: (
      <g {...LINE}>
        <path d="M-18 10 L-21 -12 L-9 -1 L0 -17 L9 -1 L21 -12 L18 10 Z" />
        <path d="M-18 16 H18" />
        <circle cx={0} cy={4} r={2.4} {...DOT} />
      </g>
    ),
  },
  "divided-kingdom": {
    label: "A crown split in two",
    frame: "dashed",
    draw: (
      <g {...LINE}>
        <path
          d="M-3 13 H-19 L-21 -9 L-10 1 L-3 -12"
          transform="translate(-2 1) rotate(-5)"
        />
        <path
          d="M3 13 H19 L21 -9 L10 1 L3 -12"
          transform="translate(2 -1) rotate(5)"
        />
        <path
          d="M0 -14 L-1.5 -6 L1.5 0 L-1.5 6 L0 16"
          strokeWidth={1.4}
          strokeDasharray="2 2.5"
        />
      </g>
    ),
  },
  exile: {
    label: "A lyre, hung up by the rivers of Babylon",
    frame: "dotted",
    draw: (
      <g {...LINE}>
        <path d="M-11 -17 C -20 -4, -15 12, 0 17 C 15 12, 20 -4, 11 -17" />
        <path d="M-15 -14 H15" />
        <g strokeWidth={1.4}>
          {[-6, 0, 6].map((x) => (
            <line key={x} x1={x} x2={x} y1={-14} y2={11} />
          ))}
        </g>
      </g>
    ),
  },
  return: {
    label: "The walls rebuilt",
    frame: "twin",
    draw: (
      <g {...LINE}>
        <path d="M-20 18 V-6 H-14 V-12 H-8 V-6 H-2 V-12 H2 V-6 H8 V-12 H14 V-6 H20 V18 Z" />
        <g strokeWidth={1.4}>
          <path d="M-20 3 H20 M-20 11 H20" />
          <path d="M-8 -6 V3 M8 -6 V3 M0 3 V11 M-12 11 V18 M12 11 V18" />
        </g>
      </g>
    ),
  },
  jesus: {
    label: "The fish, the early Christians' sign",
    frame: "double",
    draw: (
      <g {...LINE}>
        <path d="M-21 0 C -11 -15, 8 -15, 21 10" />
        <path d="M-21 0 C -11 15, 8 15, 21 -10" />
      </g>
    ),
  },
  "early-church": {
    label: "A flame, for Pentecost",
    frame: "twin",
    draw: (
      <g {...LINE}>
        <path d="M0 20 C -10 20, -15 13, -14 5 C -13 -3, -6 -6, -5 -13 C -1 -9, 1 -6, 1 -1 C 4 -5, 4 -14, 1 -21 C 10 -15, 16 -5, 14 6 C 13 14, 8 20, 0 20 Z" />
        <path
          d="M0 15 C -4 15, -6 12, -5 9 C -4 6, -1 5, 0 1 C 3 5, 5 8, 4 11 C 3.5 14, 2 15, 0 15 Z"
          strokeWidth={1.6}
        />
      </g>
    ),
  },
  "after-the-bible": {
    label: "An open book",
    frame: "solid",
    draw: (
      <g {...LINE}>
        <path d="M0 -9 C -6 -14, -14 -14, -21 -11 V14 C -14 11, -6 11, 0 16 Z" />
        <path d="M0 -9 C 6 -14, 14 -14, 21 -11 V14 C 14 11, 6 11, 0 16 Z" />
        <g strokeWidth={1.4}>
          <path d="M-16 -5 C -11 -7, -7 -7, -4 -5 M-16 1 C -11 -1, -7 -1, -4 1" />
          <path d="M16 -5 C 11 -7, 7 -7, 4 -5 M16 1 C 11 -1, 7 -1, 4 1" />
        </g>
      </g>
    ),
  },
};

/** An era's mark, as SVG children for viewBox -26 -26 52 52. */
export function EraMark({ era }: { era: EraId }) {
  return MARKS[era]?.draw ?? null;
}

export const eraMarkLabel = (era: EraId) => MARKS[era]?.label;
export const eraFrame = (era?: EraId): FrameStyle =>
  (era && MARKS[era]?.frame) || "solid";
