"use client";
/**
 * A player's play button inside the ring of how far it has gone, between
 * back and on chevrons: the reader's docked controls (Read), shared so a
 * Path stop's narration draws the same player (whole-story-touchstone).
 * It holds no audio: the page that plays passes what is playing and where.
 */
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function PlayButton({
  label,
  onClick,
  strong,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  strong?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      data-tip={label}
      onClick={onClick}
      className={cn(
        "grid size-9 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-focus",
        strong
          ? "bg-ink text-page hover:bg-ink/85"
          : "text-ink-muted hover:bg-ink/5 hover:text-ink",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function PlayRing({
  playing,
  done,
  onPlay,
  onPause,
  onPrev,
  onNext,
  prevLabel,
  nextLabel,
  where,
  time,
  big = false,
}: {
  playing: boolean;
  /** How far through, 0 to 1. */
  done: number;
  onPlay: () => void;
  onPause: () => void;
  onPrev: () => void;
  onNext: () => void;
  /** "Back a verse", "Back a part". */
  prevLabel: string;
  nextLabel: string;
  /** The ring's name: "Where in the chapter". */
  where: string;
  /** "1:02 of 4:10", read out and shown as the tip. */
  time: string;
  /** 44px targets, the ring round them (a floating pill: the dive's). */
  big?: boolean;
}) {
  const target = big ? "size-11" : undefined;
  return (
    <>
      {/* a step at a time: chevrons, not the bar-and-triangle of a track
          skip, which reads as "to the start" or "the next chapter" (Rob,
          2026-12-08) */}
      <PlayButton label={prevLabel} onClick={onPrev} className={target}>
        <ChevronLeft className="size-4" />
      </PlayButton>
      {/* the way through, as a ring round the play button (Rob, 2026-12-08) */}
      <span
        className={cn(
          "relative grid shrink-0 place-items-center",
          big ? "size-12" : "size-10",
        )}
        data-tip={time}
      >
        {/* the ring's reading for screen readers beside Play, not around
            it: a progressbar may not hold a button (check:pages,
            nested-interactive) */}
        <span
          role="progressbar"
          aria-label={where}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(done * 100)}
          aria-valuetext={time}
          className="sr-only"
        />
        <svg
          aria-hidden
          viewBox="0 0 40 40"
          className="pointer-events-none absolute inset-0 -rotate-90"
        >
          <circle
            cx="20"
            cy="20"
            r="18.5"
            fill="none"
            strokeWidth="2"
            className="stroke-rule"
          />
          <circle
            cx="20"
            cy="20"
            r="18.5"
            fill="none"
            strokeWidth="2"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${done * 100} 100`}
            className="stroke-(--speech) transition-[stroke-dasharray] duration-300 ease-linear motion-reduce:transition-none"
          />
        </svg>
        <PlayButton
          label={playing ? "Pause" : "Play"}
          onClick={playing ? onPause : onPlay}
          strong
          className={target}
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        </PlayButton>
      </span>
      <PlayButton label={nextLabel} onClick={onNext} className={target}>
        <ChevronRight className="size-4" />
      </PlayButton>
    </>
  );
}
