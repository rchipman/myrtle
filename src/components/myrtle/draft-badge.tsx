import { cn } from "@/lib/cn";

/**
 * The one mark for work that ships as a draft (a page, a sound, a reading):
 * a small outlined pill. It resets case and tracking so it reads the same
 * beside an uppercase kicker or a heading.
 */
export function DraftBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full border border-rule px-2 py-0.5 align-middle font-ui text-xs leading-none font-normal tracking-normal text-ink-muted normal-case not-italic",
        className,
      )}
    >
      Draft
    </span>
  );
}
