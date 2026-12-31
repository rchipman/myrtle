"use client";
/**
 * The hub's header (Rob, 2026-12-12, the journey rethink; on /tfl/design-system as Portrait & levels): the
 * reader's portrait, chosen from the levels reached, their level and place,
 * and how far to the next; and once, after a level up, its new portraits.
 */
import { Lock, Pencil } from "lucide-react";
import { useCallback, useId, useState } from "react";
import { Portrait } from "@/components/myrtle/portrait";
import { Popover } from "@/components/progress/progress-pop";
import { cn } from "@/lib/cn";
import { setLevelSeen, setPortrait, usePrefs } from "@/lib/prefs";
import { LEVELS, levelStanding } from "@/lib/progress/levels";
import { usePortrait } from "@/lib/progress/use-portrait";
import { ProgressBar } from "@/components/myrtle/progress-bar";
import { PANEL_RAISED, QUIET_LINK } from "@/lib/ui";
import { NameSetting } from "@/components/myrtle/name-setting";

/**
 * The reader's portrait; pressed, their name and the picker of every portrait
 * their levels open. A preview (the design system) picks in its own state and
 * leaves the name out, so trying it never changes the reader's saved profile.
 */
export function PortraitPicker({
  level,
  preview = false,
}: {
  level: number;
  preview?: boolean;
}) {
  const saved = usePortrait(level);
  const [tried, setTried] = useState<string | null>(null);
  const picked = preview ? (tried ?? saved) : saved;
  const pick = preview ? setTried : setPortrait;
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
        aria-label="Edit your name and portrait"
        aria-expanded={anchor !== null}
        aria-controls={anchor ? id : undefined}
        className="group relative flex size-24 rounded-full ring-2 ring-ink ring-offset-4 ring-offset-page focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-focus"
      >
        <Portrait id={picked} size={96} variant="medallion" alt="" />
        <span className="absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-full border border-rule-strong bg-surface-raised text-ink shadow-raised transition-transform group-hover:scale-110 motion-reduce:transition-none">
          <Pencil className="size-3.5" aria-hidden />
        </span>
      </button>
      {anchor && (
        <Popover
          id={id}
          anchor={anchor}
          onClose={close}
          label="Your name and portrait"
          side="below"
          className="flex max-h-[min(26rem,calc(100dvh-1rem))] w-[min(25rem,calc(100vw-1rem))] flex-col"
        >
          <div className="flex shrink-0 items-baseline justify-between gap-3 border-b border-rule px-4 pt-3.5 pb-2.5">
            <p className="font-ui text-sm font-medium">
              Your name and portrait
            </p>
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
            {!preview && <NameSetting />}
            <p className="mt-3 mb-2 type-kicker text-ink-muted">Portrait</p>
            <ol className="flex flex-wrap gap-x-5 gap-y-3">
              {LEVELS.slice(0, level + 1).map((lv, i) => {
                const open = i < level;
                return (
                  <li key={i}>
                    <p
                      className={cn(
                        "flex items-center gap-1 type-kicker",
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
                          onClick={() => pick(p)}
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
          <ProgressBar
            value={Math.floor(along)}
            label={`Progress to level ${level + 1}`}
            tone="gilt"
            className="mt-1.5"
          />
        </div>
      )}
    </>
  );
}

/** Whether the level-up card is showing (a new level's portraits not yet seen). */
export function useLevelUpDue(xp: number): boolean {
  const { level } = levelStanding(xp);
  const seen = usePrefs()?.levelSeen;
  return seen !== undefined && level > 1 && seen < level;
}

/**
 * After a level up, once: one slim row, as tall as the account offer it takes
 * turns with, its place and its new portraits to choose from. Readers who were
 * already past level 1 when levels came are not shown every level they
 * skipped, only the one they are at.
 */
export function LevelUp({ xp }: { xp: number }) {
  const { level, here } = levelStanding(xp);
  if (!useLevelUpDue(xp)) return null;
  return (
    <div
      role="status"
      className={cn(
        PANEL_RAISED,
        "mt-(--space-7) grid items-center gap-x-(--space-5) gap-y-(--space-2) px-(--space-4) py-(--space-4) sm:grid-cols-[minmax(0,1fr)_auto] sm:px-(--space-5)",
      )}
    >
      <div className="min-w-0">
        <p className="font-reading text-xl leading-tight text-ink">
          Level {level}: {here.place}
        </p>
        <p className="mt-0.5 font-ui text-sm text-ink-muted">
          You have {here.portraits.length === 2 ? "two" : "three"} new portraits
          to choose from.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-(--space-2) gap-y-(--space-2) sm:gap-x-(--space-5)">
        <div className="flex gap-(--space-2) sm:gap-(--space-3)">
          {here.portraits.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setPortrait(p);
                setLevelSeen(level);
              }}
              aria-label="Use this portrait"
              className="size-11 shrink-0 cursor-pointer rounded-full transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none [&>*]:block"
            >
              <Portrait id={p} size={44} variant="medallion" alt="" />
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setLevelSeen(level)}
          className={cn(QUIET_LINK, "text-ink-muted")}
        >
          Keep my portrait
        </button>
      </div>
    </div>
  );
}
