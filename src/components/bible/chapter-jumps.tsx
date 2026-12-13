"use client";

import { useCallback, useId, useLayoutEffect, useRef, useState } from "react";
import { Popover } from "@/components/progress/progress-pop";

const PILL =
  "grid h-7 min-w-7 shrink-0 place-items-center rounded-full border border-rule bg-surface-raised px-1.5 font-sans text-xs text-ink tabular-nums hover:border-gilt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/**
 * Chapter jumps on one line (Rob, 2026-12-13): as many pills as fit, then a
 * "More" button whose list holds the rest, so a book like Psalms doesn't
 * fill three lines. Measured from a hidden copy of every pill, again on resize.
 */
export function ChapterJumps({
  label,
  chapters,
}: {
  label: string;
  chapters: number[];
}) {
  const row = useRef<HTMLDivElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(chapters.length);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = useCallback(() => setAnchor(null), []);
  const id = useId();

  useLayoutEffect(() => {
    const box = row.current;
    const r = ruler.current;
    if (!box || !r) return;
    const measure = () => {
      const kids = [...r.children] as HTMLElement[];
      const gap = 8;
      const more = (kids.at(-1)?.offsetWidth ?? 60) + gap;
      const pills = kids.slice(0, -1);
      const width = box.clientWidth;
      let used = 0;
      let n = 0;
      for (const [i, p] of pills.entries()) {
        const w = p.offsetWidth + (i ? gap : 0);
        // the last pill needs no room for More after it
        const room = i === pills.length - 1 ? width : width - more;
        if (used + w > room) break;
        used += w;
        n++;
      }
      setFit(n);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [chapters]);

  const shown = chapters.slice(0, fit);
  const rest = chapters.slice(fit);
  return (
    <nav
      aria-label={label}
      className="flex min-w-0 flex-[1_1_20rem] items-center gap-(--space-2)"
    >
      <span className="shrink-0 type-ui-caption text-ink-muted">
        Jump to chapter
      </span>
      <div
        ref={row}
        className="relative flex min-w-0 flex-1 items-center gap-2 overflow-hidden"
      >
        {/* every pill, unseen, to measure what fits */}
        <div
          ref={ruler}
          aria-hidden
          className="invisible absolute top-0 left-0 flex gap-2"
        >
          {chapters.map((c) => (
            <span key={c} className={PILL}>
              {c}
            </span>
          ))}
          <span className={`${PILL} px-2.5`}>+{chapters.length} more</span>
        </div>
        {shown.map((c) => (
          <a key={c} href={`#ch-${c}`} className={PILL}>
            {c}
          </a>
        ))}
        {rest.length > 0 && (
          <button
            type="button"
            aria-expanded={anchor !== null}
            aria-controls={anchor ? id : undefined}
            onClick={(e) => {
              const el = e.currentTarget;
              setAnchor((a) => (a ? null : el));
            }}
            className={`${PILL} cursor-pointer px-2.5 font-medium aria-expanded:border-gilt`}
          >
            +{rest.length} more
          </button>
        )}
      </div>
      {anchor && (
        <Popover
          id={id}
          anchor={anchor}
          onClose={close}
          label="More chapters"
          side="below"
          className="max-h-[min(18rem,calc(100vh-1rem))] w-[min(18rem,calc(100vw-1rem))] overflow-y-auto p-(--space-2)"
        >
          <div className="flex flex-wrap gap-2">
            {rest.map((c) => (
              <a key={c} href={`#ch-${c}`} onClick={close} className={PILL}>
                {c}
              </a>
            ))}
          </div>
        </Popover>
      )}
    </nav>
  );
}
