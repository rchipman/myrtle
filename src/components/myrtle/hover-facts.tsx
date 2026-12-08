/**
 * The two or three facts a card lifts from its one sheet (src/lib/one-sheet.ts
 * `hover`), to make the reader want the rest. Spans, so it can sit inside a
 * card that lives in running text.
 */
import { cn } from "@/lib/cn";

export function HoverFacts({
  facts,
  compact = false,
  className,
}: {
  facts?: { label: string; text: string }[];
  /** One line per fact, label beside it: the hover card. */
  compact?: boolean;
  className?: string;
}) {
  if (!facts?.length) return null;
  if (compact)
    return (
      <span className={cn("block space-y-1", className)}>
        {facts.map((f) => (
          <span
            key={f.label}
            className="flex items-baseline gap-2 leading-snug"
          >
            <span className="w-[4.5rem] shrink-0 text-[0.625rem] font-medium tracking-[0.1em] text-ink-muted uppercase">
              {f.label}
            </span>
            <span className="line-clamp-2 min-w-0 flex-1 text-ink">
              {f.text}
            </span>
          </span>
        ))}
      </span>
    );
  return (
    <span className={cn("block space-y-1.5", className)}>
      {facts.map((f) => (
        <span key={f.label} className="block leading-snug">
          <span className="block text-[0.6875rem] font-medium tracking-[0.12em] text-ink-muted uppercase">
            {f.label}
          </span>
          <span className="block text-ink">{f.text}</span>
        </span>
      ))}
    </span>
  );
}
