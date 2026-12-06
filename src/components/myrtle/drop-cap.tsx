import type { ReactNode } from "react";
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
 * A paragraph that opens with an IM Fell drop cap.
 *  - plain: 3-line initial in ink, for ordinary content openers.
 *  - illuminated: the letter crossed by a myrtle sprig with a gilded flower,
 *    reserved for chapter-level openers (book intros, Path sessions, landings, About).
 * The letter stays live text; the sprig is decorative and hidden from assistive tech.
 * Never use on scripture quotes, UI text, or short cards.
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
      <span className="dropcap" data-level={level}>
        {level === "illuminated" && (
          <svg
            aria-hidden
            className="dropcap-sprig"
            viewBox="40 40 170 320"
            preserveAspectRatio="xMidYMid meet"
          >
            <SprigPaths />
          </svg>
        )}
        {lead}
      </span>
      {restNode ?? rest}
    </p>
  );
}
