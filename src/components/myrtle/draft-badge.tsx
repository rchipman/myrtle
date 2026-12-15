import { cn } from "@/lib/cn";
import { BADGE } from "@/lib/ui";

/**
 * The one mark for work that ships as a draft (a page, a sound, a reading):
 * a small outlined pill. It resets case and tracking so it reads the same
 * beside an uppercase kicker or a heading.
 */
export function DraftBadge({ className }: { className?: string }) {
  return (
    <span className={cn(BADGE, "border-rule text-ink-muted", className)}>
      Draft
    </span>
  );
}
