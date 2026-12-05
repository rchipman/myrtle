import { SprigPaths } from "./brand";
import { cn } from "@/lib/cn";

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
  level = "plain",
  className,
}: {
  children: string;
  level?: "plain" | "illuminated";
  className?: string;
}) {
  const text = children.trimStart();
  // Keep opening punctuation (e.g. a quotation mark) with the initial.
  const match = text.match(/^([“"‘'(]?)(\p{L})/u);
  const lead = match ? match[0] : text.slice(0, 1);
  const rest = text.slice(lead.length);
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
      {rest}
    </p>
  );
}
