"use client";

/**
 * The place being read, shown as a sketch on the Atlas while a chapter plays
 * (Rob, 2026-12-08: "can we use the sketches we already made?" and "overlay
 * the sketch scene at the bottom"). The sketch is the place's stand-in
 * (placeholder-place-*): its camp, village, town or great city in the look of
 * its region and era, or its kind of ground, or the sea when the sound of the
 * scene is the sea (data/atlas/landscapes.json).
 *
 * It sits large along the foot of the map, its edges melting into it: a
 * wide painted scene where there is one for the kind of place
 * (public/art/atlas/band-*), else the round sketch. When the place changes
 * the two cross-fade, and the scene shifts a little against the pointer, as if further off than the map
 * (Rob: "a bit of parallax to the mouse cursor, and fades between scenes").
 * Styles: globals.css, "The Atlas's sketch scene".
 */

import { useEffect, useRef, useState } from "react";
import type { Landscape } from "./types";
import { mediaUrl } from "@/lib/media";

export type LandView = {
  land: Landscape;
  sketch?: string;
  name?: string;
  /** a wide scene painted to sit along the foot of the screen, when there
   * is one for this kind of place: public/art/atlas/band-{kind}.webp */
  band?: string;
};

const keyOf = (v: LandView | null) => v?.band ?? v?.sketch ?? "";

function Sketch({
  view,
  gone,
  rise,
}: {
  view: LandView;
  gone?: boolean;
  rise?: boolean;
}) {
  // fixed when it comes in, so the old scene leaving does not restart it
  const [rising] = useState(rise);
  return (
    <figure
      className="atlas-sketch"
      data-look="bottom"
      data-gone={gone || undefined}
      data-rise={rising || undefined}
      data-band={view.band || undefined}
    >
      {/* the path lib/art.ts portraitSrc gives; not imported, so the
          portraits manifest stays off the client. A fixed 640px sketch. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={mediaUrl(
          view.band
            ? `/art/atlas/band-${view.band}.webp`
            : `/art/portraits/${view.sketch}-painted.webp`,
        )}
        alt=""
      />
    </figure>
  );
}

/** The sketch scene, or nothing when `view` has no sketch. */
export function MapLand({ view }: { view: LandView | null }) {
  // the sketch shown, and the one fading away after a change
  const [now, setNow] = useState(view);
  const [gone, setGone] = useState<LandView | null>(null);
  if (keyOf(view) !== keyOf(now)) {
    setGone(now);
    setNow(view);
  }
  // the pointer across the window, as -1 to 1 each way, for the parallax
  const box = useRef<HTMLDivElement>(null);
  const shown = !!(keyOf(now) || keyOf(gone));
  useEffect(() => {
    if (!shown) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const s = box.current?.style;
        s?.setProperty("--px", ((e.clientX / innerWidth) * 2 - 1).toFixed(3));
        s?.setProperty("--py", ((e.clientY / innerHeight) * 2 - 1).toFixed(3));
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
    };
  }, [shown]);
  useEffect(() => {
    if (!gone) return;
    const t = setTimeout(() => setGone(null), 1700);
    return () => clearTimeout(t);
  }, [gone]);
  if (!shown) return null;
  return (
    <div ref={box} aria-hidden className="atlas-sketches" data-look="bottom">
      {keyOf(gone) && <Sketch key={`gone ${keyOf(gone)}`} view={gone!} gone />}
      {/* where there was none, it slides up from the foot (Rob,
          2026-12-08: "vingette shoulod slide up afte rthe light come sin") */}
      {keyOf(now) && (
        <Sketch key={keyOf(now)} view={now!} rise={!keyOf(gone)} />
      )}
    </div>
  );
}
