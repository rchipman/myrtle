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
 * Where the sprig lies on each illuminated initial (Rob, 2026-12-07): one
 * size, one height, and one of two slants, forward "/" (as on B) or back
 * "\" (along the thick diagonal of M, V, X), so the flower and the stem's
 * end sit at the same distance on every letter. Only the sideways shift, in
 * em of the initial, is set per letter: onto the left stem, the left curve
 * of a round letter, or the diagonal. Reviewed as a set on /tfl/design-system#dropcaps.
 */
export const SPRIG_PLACEMENT: Record<string, [x: number, slant: "/" | "\\"]> = {
  A: [-0.13, "/"],
  B: [-0.14, "/"],
  C: [-0.12, "/"],
  D: [-0.14, "/"],
  E: [-0.14, "/"],
  F: [-0.14, "/"],
  G: [-0.12, "/"],
  H: [-0.14, "/"],
  I: [0, "/"],
  J: [-0.12, "/"],
  K: [-0.14, "/"],
  L: [-0.14, "/"],
  M: [0.06, "\\"],
  N: [-0.14, "/"],
  O: [-0.12, "/"],
  P: [-0.14, "/"],
  Q: [-0.12, "/"],
  R: [-0.14, "/"],
  S: [0, "/"],
  T: [0.05, "/"],
  U: [-0.14, "/"],
  V: [0.04, "\\"],
  W: [0.32, "/"],
  X: [0.16, "\\"],
  Y: [-0.08, "/"],
  Z: [0.1, "/"],
};

const SPRIG_SCALE = 0.95;
const SPRIG_SLANT = { "/": -8, "\\": -48 } as const;

function sprigStyle(lead: string): CSSProperties {
  const letter = lead
    .match(/\p{L}/u)?.[0]
    ?.normalize("NFD")
    .charAt(0)
    .toUpperCase();
  const [x, slant] = (letter && SPRIG_PLACEMENT[letter]) || [0, "/"];
  return {
    transform: `translate(${x}em) rotate(${SPRIG_SLANT[slant]}deg) scale(${SPRIG_SCALE})`,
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
