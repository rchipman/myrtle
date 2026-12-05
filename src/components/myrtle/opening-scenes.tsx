"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type OpeningSlide = {
  id: string;
  src: string;
  alt: string;
  title: string;
  width: number;
  height: number;
};

const HOLD_MS = 9000;

/**
 * The opening screen: 2–3 painted scenes that crossfade with a slow Ken Burns
 * pan/zoom, with `children` (wordmark and the first choice) over the scenes'
 * shared calm area.
 *
 * - Only the first scene is preloaded; the rest mount after it has loaded, so
 *   they never compete with first paint.
 * - Reduced motion: a single still scene, no rotation.
 * - Rotation pauses when the tab is hidden, and a Pause button stops it
 *   (WCAG 2.2.2, moving content that lasts more than 5 seconds).
 */
export function OpeningScenes({
  slides,
  calm,
  children,
  className,
}: {
  slides: OpeningSlide[];
  calm: "top-left" | "top-right";
  children: ReactNode;
  className?: string;
}) {
  const [active, setActive] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [firstLoaded, setFirstLoaded] = useState(false);
  const [reduced, setReduced] = useState(true); // still until we know
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const rotating = !reduced && !paused && firstLoaded && slides.length > 1;

  useEffect(() => {
    if (!rotating) return;
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      if (document.visibilityState !== "visible") return;
      timer = window.setTimeout(() => {
        setLeaving(active);
        setActive((active + 1) % slides.length);
      }, HOLD_MS);
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [rotating, active, slides.length]);

  const mounted = reduced || !firstLoaded ? slides.slice(0, 1) : slides;
  const current = slides[active] ?? slides[0];

  return (
    <div className={cn("relative", className)}>
      <div
        role="group"
        aria-roledescription="slideshow"
        aria-label="Painted scenes from the story"
        data-paused={paused || reduced}
        className="opening relative aspect-[1376/768] w-full overflow-hidden"
      >
        {mounted.map((s, i) => {
          const state =
            i === active ? "active" : i === leaving ? "leaving" : "idle";
          return (
            <Image
              key={s.id}
              src={s.src}
              alt={state === "active" ? s.alt : ""}
              aria-hidden={state !== "active"}
              width={s.width}
              height={s.height}
              sizes="(min-width: 72rem) 68rem, 100vw"
              preload={i === 0}
              onLoad={i === 0 ? () => setFirstLoaded(true) : undefined}
              onTransitionEnd={
                state === "leaving" ? () => setLeaving(null) : undefined
              }
              data-state={state}
              data-kb={i % 2 === 0 ? "a" : "b"}
              className="kb absolute inset-0 block size-full"
            />
          );
        })}
      </div>

      <div className="mt-1 flex items-center justify-center gap-3 font-sans text-xs text-fg-muted">
        <span>Illustration · {current.title}</span>
        {!reduced && slides.length > 1 && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            className="rounded-full border border-rule px-2.5 py-0.5 hover:border-rule-strong hover:text-fg"
          >
            {paused ? "Play scenes" : "Pause scenes"}
          </button>
        )}
      </div>
      <div
        className={cn(
          "relative mt-5 lg:absolute lg:mt-0 lg:w-[20rem] lg:max-w-[36%]",
          calm === "top-left"
            ? "lg:top-[10%] lg:left-[7%]"
            : "lg:top-[10%] lg:right-[7%]",
        )}
      >
        <div className="rounded-[1.25rem] lg:bg-bg/88 lg:p-5 lg:shadow-card lg:backdrop-blur-sm">
          {children}
        </div>
      </div>
    </div>
  );
}
