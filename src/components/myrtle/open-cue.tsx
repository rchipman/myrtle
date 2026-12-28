import { cn } from "@/lib/cn";

/**
 * "Open →", the visible action a clickable card ends with (RULES). The card
 * or row around it is the link and carries `group`, so the arrow moves with it.
 */
export function OpenCue({ className }: { className?: string }) {
  return (
    <span className={cn("block type-ui-label text-ink", className)}>
      Open{" "}
      <span
        aria-hidden
        className="inline-block transition-transform motion-safe:group-hover:translate-x-1"
      >
        →
      </span>
    </span>
  );
}
