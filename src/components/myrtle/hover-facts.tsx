/**
 * The two or three facts a card lifts from its one sheet (src/lib/one-sheet.ts
 * `hover`), to make the reader want the rest. Spans, so it can sit inside a
 * card that lives in running text.
 */
import { cn } from "@/lib/cn";

export function HoverFacts({
  facts,
  className,
}: {
  facts?: { label: string; text: string }[];
  className?: string;
}) {
  if (!facts?.length) return null;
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
