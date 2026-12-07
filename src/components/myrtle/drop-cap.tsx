import type { CSSProperties, ReactNode } from "react";
import { SprigPaths } from "./brand";
import { cn } from "@/lib/cn";

/** Splits a paragraph into its drop-cap initial (with any opening punctuation) and the rest. */
export function splitDropCap(text: string): { lead: string; rest: string } {
  const t = text.trimStart();
  // Keep opening punctuation (e.g. a quotation mark) with the initial.
  const match = t.match(/^([“"‘'(]?)(\p{L})/u);
  const lead = match ? match[0] : t.slice(0, 1);
  return { lead, rest: t.slice(lead.length) };
}

/**
 * Where the sprig lies on each illuminated initial, so it winds through that
 * letter's own open space rather than sitting the same way on every letter:
 * [x, y] shift in em of the initial, rotation in degrees, scale, and whether
 * it is mirrored (stem bottom-right, flower top-left). Reviewed as a set on
 * /design#dropcaps.
 */
export const SPRIG_PLACEMENT: Record<
  string,
  [x: number, y: number, rotate: number, scale: number, mirror?: 1]
> = {
  A: [-0.13, 0.02, -6, 0.95],
  B: [-0.14, 0, -8, 0.95],
  C: [0.26, 0, 2, 0.85],
  D: [0.24, 0, 4, 0.8],
  E: [0.15, 0.05, 0, 0.75],
  F: [0.12, 0.1, 0, 0.75],
  G: [0.24, 0, 4, 0.82],
  H: [0.18, 0, 4, 0.8],
  I: [0, 0, -12, 1],
  J: [-0.12, -0.02, -10, 0.95],
  K: [0.2, 0, 4, 0.8],
  L: [0.18, 0.02, 8, 0.82],
  M: [0.1, 0, 0, 1],
  N: [0.3, -0.02, 6, 0.72],
  O: [0.26, 0, 2, 0.8],
  P: [0.12, 0.14, 0, 0.7],
  Q: [0.25, -0.02, 2, 0.8],
  R: [0.2, 0.04, 10, 0.85],
  S: [0, 0, 0, 0.95],
  T: [0.2, 0.12, -4, 0.7],
  U: [0.25, -0.03, 0, 0.8],
  V: [-0.15, 0, -10, 0.95],
  W: [0.32, -0.03, 2, 0.8],
  X: [-0.12, 0.02, -4, 0.95],
  Y: [-0.08, 0.02, -8, 0.9],
  Z: [0.2, 0.12, 12, 0.6],
};

function sprigStyle(lead: string): CSSProperties {
  const letter = lead
    .match(/\p{L}/u)?.[0]
    ?.normalize("NFD")
    .charAt(0)
    .toUpperCase();
  const [x, y, r, k, m] = (letter && SPRIG_PLACEMENT[letter]) || [0, 0, 0, 1];
  return {
    transform: `translate(${x}em, ${y}em) rotate(${r}deg) scale(${m ? -k : k}, ${k})`,
  };
}

/**
 * A paragraph that opens with an IM Fell drop cap.
 *  - plain: 3-line initial in ink, for ordinary content openers.
 *  - illuminated: the letter crossed by a myrtle sprig with a gilded flower,
 *    laid to suit each letter (SPRIG_PLACEMENT), reserved for chapter-level openers (book intros, Path sessions, landings, About).
 * The letter stays live text; the sprig is decorative and hidden from assistive tech.
 * Never use on scripture quotes, UI text, or short cards (a whole chapter of
 * scripture is an opener: the Bible reader uses DropCapInitial).
 */
export function DropCapParagraph({
  children,
  rest: restNode,
  level = "plain",
  className,
}: {
  children: string;
  /** Rendered after the initial in place of the plain rest of `children`
   * (e.g. the same text with Then & Now chips). Use `splitDropCap` to get it. */
  rest?: ReactNode;
  level?: "plain" | "illuminated";
  className?: string;
}) {
  const { lead, rest } = splitDropCap(children);
  return (
    <p className={cn("dropcap-p", className)}>
      <DropCapInitial lead={lead} level={level} />
      {restNode ?? rest}
    </p>
  );
}

/** The initial alone, for text that is not one plain paragraph (a chapter of scripture). */
export function DropCapInitial({
  lead,
  level = "plain",
}: {
  lead: string;
  level?: "plain" | "illuminated";
}) {
  return (
    <span className="dropcap" data-level={level}>
      {level === "illuminated" && (
        <svg
          aria-hidden
          className="dropcap-sprig"
          style={sprigStyle(lead)}
          viewBox="40 40 170 320"
          preserveAspectRatio="xMidYMid meet"
        >
          <SprigPaths />
        </svg>
      )}
      {lead}
    </span>
  );
}
