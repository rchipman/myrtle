"use client";

/**
 * The scene at the foot of the chapter page (Rob, 2026-12-08: "bottom of the
 * page for sure"; "the weather on the text as well"): the painted place the
 * verses are in, faint along the bottom of the screen, behind the text, and
 * while the chapter is read aloud, the weather of the sound under it. It
 * follows the narration while that plays and the scrolling otherwise, and
 * fades from one scene to the next. The waves menu turns either off
 * (lib/scene-look.ts); the art switch off hides the painted scenes too.
 */
import Image from "next/image";
import { useEffect, useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { artBg } from "@/lib/art-bg";
import { setAiArt, useAiArt } from "@/lib/prefs";
import { useSceneLook } from "@/lib/scene-look";
import type { SceneRun } from "@/lib/content/chapter-scenes";

/** Sent by the read-along: the verse being read, and the sound under it. */
export const READ_SCENE = "myrtle:read-scene";
export type ReadScene = {
  playing: boolean;
  verse: number;
  clip: string | null;
};

/** The weathers there are (globals.css, .atlas-scene-*). */
const WEATHERS = ["storm", "underwater", "waves", "crowd"];

/** The invitation to the scenes: put aside for the visit ("Not now", the
 * close button), or for good ("Don't ask again", or the sketches turned on)
 * (Rob, 2026-12-08). */
const INVITED = "myrtle:scenes-invited";
const invited = new Set<() => void>();
function useInvited() {
  return useSyncExternalStore(
    (on) => {
      invited.add(on);
      return () => invited.delete(on);
    },
    () =>
      localStorage.getItem(INVITED) === "1" ||
      sessionStorage.getItem(INVITED) === "1",
    () => true,
  );
}
function markInvited(forGood: boolean) {
  (forGood ? localStorage : sessionStorage).setItem(INVITED, "1");
  for (const on of invited) on();
}

export function ReadingScene({ runs }: { runs: SceneRun[] }) {
  const look = useSceneLook();
  const ai = useAiArt();
  const asked = useInvited();
  const [read, setRead] = useState<ReadScene>({
    playing: false,
    verse: 0,
    clip: null,
  });
  const [scrolled, setScrolled] = useState(1);
  useEffect(() => {
    const on = (e: Event) => setRead((e as CustomEvent<ReadScene>).detail);
    window.addEventListener(READ_SCENE, on);
    return () => window.removeEventListener(READ_SCENE, on);
  }, []);
  // the verse at the reading line, a little below the middle of the screen
  useEffect(() => {
    if (runs.length < 2) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      const line = innerHeight * 0.6;
      let at = 1;
      for (const r of runs) {
        const el = [
          ...document.querySelectorAll<HTMLElement>(`[id$="-v${r.from}"]`),
        ].find((e) => e.offsetParent);
        if (el && el.getBoundingClientRect().top < line) at = r.from;
      }
      setScrolled(at);
    };
    const on = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    addEventListener("scroll", on, { passive: true });
    return () => {
      removeEventListener("scroll", on);
      cancelAnimationFrame(frame);
    };
  }, [runs]);

  // past the last verse the painting gives way to the chapter's end: the
  // award, the questions, the next chapter (Rob, 2026-12-08: "the bottom
  // stuff ... not so good with the scenes present")
  const [past, setPast] = useState(false);
  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      // the translation on show: the others stay mounted, hidden
      const text = [
        ...document.querySelectorAll<HTMLElement>("main .read-scripture"),
      ].find((e) => e.offsetParent);
      if (text)
        setPast(text.getBoundingClientRect().bottom < innerHeight * 0.6);
    };
    const on = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    // switching translation shows one text and hides another
    const shown = new ResizeObserver(on);
    for (const e of document.querySelectorAll("main .read-scripture"))
      shown.observe(e);
    return () => {
      shown.disconnect();
      removeEventListener("scroll", on);
      removeEventListener("resize", on);
      cancelAnimationFrame(frame);
    };
  }, []);

  const verse = read.playing ? read.verse : scrolled;
  const now = runs.findLast((r) => r.from <= verse)?.band ?? runs[0]?.band;
  const bands = [...new Set(runs.map((r) => r.band))];
  const clip = read.playing && look.weather ? read.clip : null;
  // AI art off hides the painted scenes: the first time such a reader
  // listens to a chapter that has them, a word that they are there, and
  // the sketches alone a tap away (Rob, 2026-12-08: "encourage them to
  // check out the vingettes in case they find it enjoyable")
  const invite =
    read.playing && ai === "off" && look.scenes && bands.length > 0 && !asked;
  return (
    <>
      {invite && <ScenesInvite band={now} />}
      <div
        aria-hidden
        data-past={past || undefined}
        className="read-scene-box pointer-events-none fixed inset-0 z-[5] transition-opacity duration-700 data-past:opacity-0 motion-reduce:transition-none"
      >
        <div className="read-weather atlas-scene absolute inset-0">
          {WEATHERS.map((k) => (
            <div
              key={k}
              className={`atlas-scene-${k}`}
              data-on={clip === k || undefined}
            />
          ))}
        </div>
        {look.scenes && bands.length > 0 && (
          // the text thins into the painting, not cut off by it (Rob,
          // 2026-12-08: "fade the letters at the bottom of the screen into
          // the scene a bit"); never all the way, a line read there stays
          // legible
          <div className="read-scene-veil absolute inset-x-0 bottom-0 bg-linear-to-b from-transparent to-page/75" />
        )}
        {look.scenes && bands.length > 0 && (
          <div className="read-scene">
            {bands.map((k) => (
              // the strip is min(18rem, 34vh) tall and cropped to cover, so
              // on a phone it is drawn wider than the screen (the paintings
              // are 1584 by 672): ask for whichever is wider. The scene
              // showing is often the page's LCP, so it goes first.
              <Image
                key={k}
                src={`/art/atlas/band-${k}.webp`}
                alt=""
                fill
                sizes="max(100vw, min(42.5rem, 81vh))"
                loading={k === now ? "eager" : undefined}
                fetchPriority={k === now ? "high" : undefined}
                data-on={k === now || undefined}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

/** The invitation, with a look at the scene itself washed across its top,
 * the way the award cards show their sketch (Rob, 2026-12-08: "put a
 * sketch in there like the award popovers"). The one painted scene that
 * shows with AI art off: it is how the reader decides (Rob: "only that one
 * would be exempt"). */
function ScenesInvite({ band }: { band?: string }) {
  return (
    <div
      role="status"
      className="scenes-invite fixed right-3 bottom-52 z-40 max-w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-rule bg-surface-raised/95 p-3 font-ui text-sm shadow-raised backdrop-blur-sm transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none md:right-5 md:bottom-36 starting:translate-y-1.5 starting:opacity-0"
    >
      {band && (
        <span
          aria-hidden
          className="scene-peek pointer-events-none -mx-3 -mt-3 mb-1 block h-24 bg-cover bg-[center_85%] opacity-70 mask-b-from-40% mask-b-to-100% dark:opacity-60"
          style={{
            backgroundImage: artBg(`/art/atlas/band-${band}.webp`, 352),
          }}
        />
      )}
      <p className="relative text-ink">
        This reading has painted scenes along the foot of the page.
      </p>
      <p className="mt-1 text-xs text-ink-muted">
        They are AI-assisted sketches, so your art setting hides them. You can
        show just the sketches and keep the rest of the AI art off.
      </p>
      <div className="mt-2.5 flex flex-wrap gap-x-1 gap-y-1.5 whitespace-nowrap">
        <button
          type="button"
          onClick={() => {
            setAiArt("on");
            markInvited(true);
          }}
          className="rounded-full bg-ink px-3 py-1 text-xs font-medium text-on-ink hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          Show the sketches
        </button>
        <button
          type="button"
          onClick={() => markInvited(false)}
          className="rounded-full px-2 py-1 text-xs text-ink-muted hover:text-ink"
        >
          Not now
        </button>
        <button
          type="button"
          onClick={() => markInvited(true)}
          className="rounded-full px-2 py-1 text-xs text-ink-muted hover:text-ink"
        >
          Don&rsquo;t ask again
        </button>
      </div>
      <p className="mt-2 text-xs text-ink-muted">
        You can change this any time in Art settings, from the My Journey menu.
      </p>
      <button
        type="button"
        onClick={() => markInvited(false)}
        aria-label="Close"
        className="absolute top-2 right-2 grid size-6 place-items-center rounded-full text-ink-muted hover:text-ink"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}
