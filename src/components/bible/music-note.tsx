"use client";
/**
 * The note that names a new piece of music for a moment (Rob, 2026-12-08:
 * "when music changes ... say what it is and who wrote it and when"): under
 * a reading beside the speaker's chip, and on the Path board at its top left
 * (path-board-sound). The place is the caller's; the last piece stays in it
 * while the note fades out.
 */
import { Music } from "lucide-react";
import { cn } from "@/lib/cn";

export type Piece = { title: string; credit: string; year?: number };

export function MusicNote({
  piece,
  shown,
  className,
}: {
  piece: Piece;
  shown: boolean;
  /** Where it sits: a fixed or absolute place. */
  className?: string;
}) {
  return (
    <div
      aria-live="polite"
      aria-hidden={!shown}
      className={cn(
        "z-40 flex max-w-[60vw] items-center gap-2.5 rounded-full border border-rule bg-surface-raised/95 py-1 pr-4 pl-1 font-ui shadow-raised backdrop-blur-sm transition-[opacity,translate,bottom] duration-200 ease-out motion-reduce:transition-none starting:translate-y-1.5 starting:opacity-0",
        shown
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-1.5 opacity-0",
        className,
      )}
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-sunken text-ink-muted">
        <Music aria-hidden className="size-4" />
      </span>
      <span className="min-w-0">
        {/* no eyebrow: the note says it is music (Rob, 2026-12-08); the speaker chip's height, long names end in an ellipsis */}
        <span className="sr-only">Music: </span>
        <span className="block truncate font-reading text-base leading-tight">
          {piece.title}
        </span>
        <span className="block truncate text-xs text-ink-muted">
          {piece.credit}
          {piece.year ? `, ${piece.year}` : ""}
        </span>
      </span>
    </div>
  );
}
