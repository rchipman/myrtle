"use client";

import Image from "@/components/myrtle/media-image";
import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/cn";
import { creditLine } from "@/lib/credit";

export type HeroPainting = {
  src: string;
  alt: string;
  title: string;
  credit: string;
  /** Where the painting's subject sits, 0 to 1 across and down. */
  focus: [number, number];
};

/** How long each painting shows before the next fades in. */
const HOLD_MS = 9000;
/** The crossfade, in ms; the slow push runs across hold and fade together. */
const FADE_MS = 2000;

/**
 * The home hero's background when AI art is set to sketches or off (Rob,
 * 2026-12-08: "lets improve the front door somehow, maybe we bring ken burns
 * back for these paintings and make them backgrounds"): the books' openly
 * licensed paintings, in story order, across the whole width of the screen,
 * each pushing in slowly toward its subject, then fading into the next.
 *
 * - Only the painting showing and the one after it are mounted.
 * - Reduced motion: the first painting, still.
 * - Rotation pauses when the tab is hidden, and the Pause button stops it
 *   (WCAG 2.2.2).
 */
export function HeroPaintings({
  paintings,
  className,
}: {
  paintings: HeroPainting[];
  className?: string;
}) {
  const [active, setActive] = useState(0);
  /** The painting fading out, still moving as it goes. */
  const [prev, setPrev] = useState<number | null>(null);
  const [reduced, setReduced] = useState(true); // still until we know
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    const vis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => {
      mq.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  const moving = !reduced && !paused && !hidden && paintings.length > 1;

  useEffect(() => {
    if (!moving) return;
    const t = window.setTimeout(() => {
      setPrev(active);
      setActive((active + 1) % paintings.length);
    }, HOLD_MS);
    return () => window.clearTimeout(t);
  }, [moving, active, paintings.length]);

  const next = (active + 1) % paintings.length;
  const shown = paintings[active];

  return (
    <div className={cn("relative overflow-hidden", className)}>
      {paintings.map((p, i) => {
        if (i !== active && i !== next && i !== prev) return null;
        const on = i === active;
        const pushing = (on || i === prev) && !reduced;
        // alternate the push so one painting drifts left, the next right
        const drift = i % 2 ? "-1.5%" : "1.5%";
        return (
          <div
            key={p.src}
            aria-hidden={!on}
            className="absolute inset-0 transition-opacity ease-in-out"
            style={{ opacity: on ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
          >
            <Image
              src={p.src}
              alt={on ? p.alt : ""}
              fill
              // the first painting is the home page's LCP: a preload link in
              // the head fetches it before the client code runs (Next 16's
              // preload; priority is deprecated)
              preload={i === 0}
              fetchPriority={i === 0 ? "high" : undefined}
              sizes="100vw"
              className={cn(
                "object-cover",
                pushing && "hero-ken-burns",
                paused && "[animation-play-state:paused]",
              )}
              style={
                {
                  objectPosition: `${p.focus[0] * 100}% ${p.focus[1] * 100}%`,
                  transformOrigin: `${p.focus[0] * 100}% ${p.focus[1] * 100}%`,
                  "--drift": drift,
                  animationDuration: `${HOLD_MS + FADE_MS * 2}ms`,
                } as React.CSSProperties
              }
            />
          </div>
        );
      })}
      {/* a woven canvas over the paint, so the band reads as painted cloth */}
      <div aria-hidden className="hero-canvas absolute inset-0" />
      {/* the paper wash, so the headline and buttons read over any painting */}
      <div aria-hidden className="hero-wash absolute inset-0" />
      {/* the credit: on phones the wash has turned to paper by the band's
          foot, so it is set in ink there; on wide screens it sits on the
          painting, in white (Rob, 2026-12-09: not legible on mobile) */}
      <div className="absolute right-(--space-4) bottom-(--space-3) left-(--space-4) flex items-center justify-end gap-2 font-ui text-xs text-ink-muted lg:text-white lg:[text-shadow:0_1px_3px_rgb(0_0_0/0.7)]">
        <p className="min-w-0 truncate">
          {shown.title} · {creditLine(shown.credit)}
        </p>
        {paintings.length > 1 && !reduced && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play the paintings" : "Pause the paintings"}
            className="grid size-7 shrink-0 place-items-center rounded-full bg-ink/10 text-ink hover:bg-ink/20 lg:bg-black/35 lg:text-white lg:hover:bg-black/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {paused ? (
              <Play aria-hidden className="size-3.5 translate-x-px" />
            ) : (
              <Pause aria-hidden className="size-3.5" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
