import { cn } from "@/lib/cn";

/**
 * The one loading line: "Loading your progress…" in muted ink. A page-level
 * one (the default) holds a screen's height, so the footer does not jump
 * when the page draws (the audit: CLS 0.77 on /journey); an inline one
 * (inline) is small and takes only its line.
 */
export function Loading({
  what,
  inline = false,
  className,
}: {
  /** What is loading, after the word: "your progress". Leave out for "Loading…". */
  what?: string;
  inline?: boolean;
  className?: string;
}) {
  return (
    <p
      role="status"
      aria-busy="true"
      className={cn(
        "font-ui text-ink-muted",
        inline ? "text-sm" : "mt-10 min-h-dvh",
        className,
      )}
    >
      {what ? `Loading ${what}…` : "Loading…"}
    </p>
  );
}
