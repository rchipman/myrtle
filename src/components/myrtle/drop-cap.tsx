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
 * Where the sprig lies on each illuminated initial: along one of the letter's
 * own strokes (the left stem of B, D, E, F, H, K, L, N, P, R, U, all laid
 * as B is; the left curve of C, G, O, Q; the thick diagonal of M, V, X, Z), as [x, y] shift in em of the initial and rotation in
 * degrees. The sprig is the same size on every letter (Rob, 2026-12-07);
 * only where it lies changes. Reviewed as a set on /design#dropcaps.
 */
export const SPRIG_PLACEMENT: Record<
  string,
  [x: number, y: number, rotate: number]
> = {
  A: [-0.13, 0.02, -6],
  B: [-0.14, 0, -8],
  C: [-0.12, 0, -6],
  D: [-0.14, 0, -8],
  E: [-0.14, 0, -8],
  F: [-0.14, 0, -8],
  G: [-0.12, 0, -6],
  H: [-0.14, 0, -8],
  I: [0, 0, -12],
  J: [-0.12, -0.02, -10],
  K: [-0.14, 0, -8],
  L: [-0.14, 0, -8],
  M: [0.06, 0, -52],
  N: [-0.14, 0, -8],
  O: [-0.12, 0, -6],
  P: [-0.14, 0, -8],
  Q: [-0.12, 0, -6],
  R: [-0.14, 0, -8],
  S: [0, 0, 0],
  T: [0.05, 0, -6],
  U: [-0.14, 0, -8],
  V: [0.04, 0, -50],
  W: [0.32, -0.03, 2],
  X: [0.16, -0.04, -42],
  Y: [-0.08, 0.02, -8],
  Z: [0.04, 0.02, 16],
};

/** The sprig's size on every letter. */
const SPRIG_SCALE = 0.95;

function sprigStyle(lead: string): CSSProperties {
  const letter = lead
    .match(/\p{L}/u)?.[0]
    ?.normalize("NFD")
    .charAt(0)
    .toUpperCase();
  const [x, y, r] = (letter && SPRIG_PLACEMENT[letter]) || [0, 0, 0];
  return {
    transform: `translate(${x}em, ${y}em) rotate(${r}deg) scale(${SPRIG_SCALE})`,
  };
}

/**
 * A paragraph that opens with an IM Fell drop cap.
 *  - plain: 3-line initial in ink, for ordinary content openers.
 *  - illuminated: the letter crossed by a myrtle sprig with a gilded flower,
 *    laid along a stroke of each letter (SPRIG_PLACEMENT), reserved for chapter-level openers (book intros, Path sessions, landings, About).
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
