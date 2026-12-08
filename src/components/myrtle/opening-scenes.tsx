"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { brushWipe } from "./brush-wipe";

export type OpeningSlide = {
  id: string;
  src: string;
  alt: string;
  title: string;
  width: number;
  height: number;
};

const HOLD_MS = 8000;

/**
 * The opening screen's painted scenes, in story order. Each holds still, then
 * brush strokes scrape it back to the page and paint the next one on
 * (brush-wipe.ts; Rob, 2026-12-07).
 *
 * - Only the first scene is preloaded; after it has loaded, just the one
 *   showing and the one after it are mounted, so the next is ready in time
 *   and the rest never load until their turn.
 * - Reduced motion: a single still scene, no rotation.
 * - Rotation pauses when the tab is hidden, and a Pause button stops it
 *   (WCAG 2.2.2, moving content that lasts more than 5 seconds). A change
 *   already under way finishes.
 */
export function OpeningScenes({
  slides,
  sizes = "(min-width: 64rem) 40rem, 100vw",
  className,
}: {
  slides: OpeningSlide[];
  sizes?: string;
  className?: string;
}) {
  const [active, setActive] = useState(0);
  /** The scene being brushed in, while a change runs. */
  const [incoming, setIncoming] = useState<number | null>(null);
  const [firstLoaded, setFirstLoaded] = useState(false);
  const [reduced, setReduced] = useState(true); // still until we know
  const [paused, setPaused] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const images = useRef(new Map<number, HTMLImageElement>());
  const wipe = useRef<ReturnType<typeof brushWipe> | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const rotating = !reduced && !paused && firstLoaded && slides.length > 1;
  const next = (active + 1) % slides.length;

  useEffect(() => {
    if (!rotating || incoming !== null) return;
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      if (document.visibilityState !== "visible") return;
      timer = window.setTimeout(() => {
        const from = images.current.get(active);
        const to = images.current.get(next);
        const c = canvas.current;
        // the next painting not loaded yet: give it another hold
        if (!from || !to || !c || !to.complete || !to.naturalWidth)
          return schedule();
        // hidden (AI art off shows the paintings instead): nothing to brush
        if (!c.clientWidth || !c.clientHeight) return schedule();
        wipe.current = brushWipe(c, from, to, active * 31 + 7);
        wipe.current.cover();
        setIncoming(next);
      }, HOLD_MS);
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [rotating, active, next, incoming]);

  useEffect(() => {
    if (incoming === null || !wipe.current) return;
    const w = wipe.current;
    let live = true;
    w.run().then(() => {
      if (!live) return;
      setActive(incoming);
      setIncoming(null);
    });
    return () => {
      live = false;
      w.cancel();
    };
  }, [incoming]);

  // The new scene is showing in the page before the canvas lets go of it.
  useLayoutEffect(() => {
    if (incoming === null && wipe.current) {
      wipe.current.clear();
      wipe.current = null;
    }
  }, [incoming, active]);

  const shown = new Set(
    reduced || !firstLoaded ? [0] : [active, next, incoming ?? active],
  );
  const current = slides[incoming ?? active] ?? slides[0];

  return (
    <div className={cn("relative", className)}>
      <div
        role="group"
        aria-roledescription="slideshow"
        aria-label="Painted scenes from the story"
        data-paused={paused || reduced}
        data-changing={incoming !== null}
        className="opening relative aspect-[1376/768] w-full"
      >
        {/* the used canvas the scenes are painted on (art:ground) */}
        <div aria-hidden className="opening-ground" />
        {slides.map((s, i) => {
          if (!shown.has(i)) return null;
          const on = i === active && incoming === null;
          return (
            <Image
              key={s.id}
              ref={(el) => {
                if (el) images.current.set(i, el);
                else images.current.delete(i);
              }}
              src={s.src}
              alt={on ? s.alt : ""}
              aria-hidden={!on}
              width={s.width}
              height={s.height}
              sizes={sizes}
              preload={i === 0}
              onLoad={i === 0 ? () => setFirstLoaded(true) : undefined}
              data-state={on ? "active" : "idle"}
              className="scene-still absolute inset-0 block size-full"
            />
          );
        })}
        <canvas
          ref={canvas}
          aria-hidden
          className="pointer-events-none absolute inset-0 size-full"
        />
      </div>

      <div className="mt-1 flex items-center justify-center gap-3 font-ui text-xs text-ink-muted">
        <span>Illustration · {current.title}</span>
        {!reduced && slides.length > 1 && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            className="rounded-full border border-rule px-2.5 py-0.5 hover:border-rule-strong hover:text-ink"
          >
            {paused ? "Play scenes" : "Pause scenes"}
          </button>
        )}
      </div>
    </div>
  );
}
