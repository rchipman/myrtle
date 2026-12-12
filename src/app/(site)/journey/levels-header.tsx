"use client";
/**
 * The hub's header (Rob, 2026-12-12, from /design/journey-rethink): the
 * reader's portrait, chosen from the levels reached, their level and place,
 * and how far to the next; and once, after a level up, its new portraits.
 */
import { Lock, Pencil } from "lucide-react";
import { type ReactNode, useCallback, useId, useState } from "react";
import { Portrait } from "@/components/myrtle/portrait";
import { Popover } from "@/components/progress/progress-pop";
import { cn } from "@/lib/cn";
import { setLevelSeen, setPortrait, usePrefs } from "@/lib/prefs";
import { LEVELS, levelStanding } from "@/lib/progress/levels";
import { usePortrait } from "@/lib/progress/use-portrait";

/** The reader's portrait; pressed, the picker of every portrait their levels open. */
export function PortraitPicker({
  level,
  children,
}: {
  level: number;
  /** Laid over the portrait (the review pip). */
  children?: ReactNode;
}) {
  const picked = usePortrait(level);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const id = useId();
  const close = useCallback(() => setAnchor(null), []);
  return (
    <span className="relative flex shrink-0">
      <button
        type="button"
        onClick={(e) => {
          const el = e.currentTarget;
          setAnchor((a) => (a ? null : el));
        }}
        aria-label="Choose your portrait"
        aria-expanded={anchor !== null}
        aria-controls={anchor ? id : undefined}
        className="group relative flex size-24 rounded-full ring-2 ring-ink ring-offset-4 ring-offset-page focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-focus"
      >
        <Portrait id={picked} size={96} variant="medallion" alt="" />
        <span className="absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-full border border-rule-strong bg-surface-raised text-ink shadow-raised transition-transform group-hover:scale-110 motion-reduce:transition-none">
          <Pencil className="size-3.5" aria-hidden />
        </span>
      </button>
      {children}
      {anchor && (
        <Popover
          id={id}
          anchor={anchor}
          onClose={close}
          label="Your portrait"
          side="below"
          className="flex max-h-[min(22rem,calc(100dvh-1rem))] w-[min(25rem,calc(100vw-1rem))] flex-col"
        >
          <div className="flex shrink-0 items-baseline justify-between gap-3 border-b border-rule px-4 pt-3.5 pb-2.5">
            <p className="font-ui text-sm font-medium">Your portrait</p>
            <button
              type="button"
              onClick={() => {
                anchor.focus();
                close();
              }}
              className="font-ui text-sm text-ink-muted underline underline-offset-4"
            >
              Done
            </button>
          </div>
          {/* the levels reached, then the next one locked; the rest summed up */}
          <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pt-3 pb-4">
            <ol className="flex flex-wrap gap-x-5 gap-y-3">
              {LEVELS.slice(0, level + 1).map((lv, i) => {
                const open = i < level;
                return (
                  <li key={i}>
                    <p
                      className={cn(
                        "flex items-center gap-1 font-ui text-[0.6875rem] tracking-[0.08em] uppercase",
                        open ? "text-ink-muted" : "text-ink-muted/70",
                      )}
                    >
                      {!open && <Lock className="size-2.5" aria-hidden />}
                      {i + 1} · {lv.place}
                    </p>
                    <div className="mt-1.5 flex gap-2">
                      {lv.portraits.map((p) => (
                        <button
                          key={p}
                          type="button"
                          disabled={!open}
                          onClick={() => setPortrait(p)}
                          aria-label={open ? "Use this portrait" : "Locked"}
                          aria-pressed={picked === p}
                          className={cn(
                            "grid size-11 shrink-0 place-items-center overflow-hidden rounded-full transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none [&>*]:block",
                            open && "hover:scale-105",
                            picked === p &&
                              "ring-2 ring-gilt ring-offset-2 ring-offset-surface-raised",
                          )}
                        >
                          <Portrait
                            id={p}
                            size={44}
                            variant="medallion"
                            locked={!open}
                            alt=""
                          />
                        </button>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ol>
            {level + 1 < LEVELS.length && (
              <p className="mt-3 font-ui text-xs text-ink-muted">
                {LEVELS.length - level - 1} more levels after that, each with
                new people from its part of the story.
              </p>
            )}
          </div>
        </Popover>
      )}
    </span>
  );
}

/** The level and the way to the next, under the reader's name. */
export function LevelLine({ xp }: { xp: number }) {
  const { level, here, next, toNext, along } = levelStanding(xp);
  return (
    <>
      <p className="mt-1 font-ui text-ink-muted">
        {here.title} · Level {level}, {here.place} · {xp} XP
      </p>
      {next && (
        <div className="mx-auto mt-3 max-w-sm font-ui sm:mx-0">
          <p className="text-sm">
            {toNext} XP to level {level + 1}, <strong>{next.place}</strong>:{" "}
            {next.portraits.length} new portraits
          </p>
          <span
            role="progressbar"
            aria-label={`Progress to level ${level + 1}`}
            aria-valuenow={Math.floor(along)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-rule"
          >
            <span
              className="block h-full rounded-full bg-gilt transition-[width] duration-500 motion-reduce:transition-none"
              style={{ width: `${along}%` }}
            />
          </span>
        </div>
      )}
    </>
  );
}

/**
 * After a level up, once: its place and its new portraits to choose from.
 * Readers who were already past level 1 when levels came are not shown
 * every level they skipped, only the one they are at.
 */
export function LevelUp({ xp }: { xp: number }) {
  const { level, here } = levelStanding(xp);
  const seen = usePrefs()?.levelSeen;
  if (seen === undefined || level <= 1 || seen >= level) return null;
  return (
    <div
      role="status"
      className="mt-6 flex flex-col items-center gap-4 rounded-lg border border-rule bg-surface-raised px-6 py-6 text-center shadow-raised"
    >
      <p className="font-ui text-xs tracking-[0.2em] text-gilt uppercase">
        Level {level}
      </p>
      <p className="type-headline-m">{here.place}</p>
      <p className="font-ui text-sm text-ink-muted">
        New portraits to choose from
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {here.portraits.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => {
              setPortrait(p);
              setLevelSeen(level);
            }}
            aria-label="Use this portrait"
            className="rounded-full transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none"
          >
            <Portrait id={p} size={72} variant="medallion" alt="" />
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setLevelSeen(level)}
        className="font-ui text-sm text-ink-muted underline underline-offset-4"
      >
        Keep my portrait
      </button>
    </div>
  );
}
