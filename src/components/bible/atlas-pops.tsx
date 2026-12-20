"use client";
/**
 * Notes that come up on the Atlas while the mini reader reads a chapter, and
 * go again (Rob, 2026-12-08: "like VHS pop-up video, but maybe not as
 * cutesy"): a scene beginning, a fact about it, a picture of it, a word it
 * uses, and the power over a place the map goes to. Two at most; each stays
 * long enough to read, and a newer one moves the oldest on. Smooth (Rob:
 * "the notes fade and stacking is a bit janky"): a note opens its room as it
 * fades in and closes it as it fades out, so the others glide rather than
 * jump, and notes that come together arrive one after another.
 */
import Image from "@/components/myrtle/media-image";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ArtSwap } from "@/components/myrtle/art-swap";
import { cn } from "@/lib/cn";
import { MINI_POP, type MiniPop } from "@/lib/mini-reader";
import { PANEL_FLOATING } from "@/lib/ui";
import { creditLine } from "@/lib/credit";

const KIND: Record<MiniPop["kind"], string> = {
  scene: "Scene",
  note: "Note",
  picture: "Picture",
  thing: "Note",
  word: "Then & Now",
  power: "Power",
};

/** How long a note stays: longer for more words, 7 to 16 seconds. */
const stay = (p: MiniPop) =>
  Math.min(16000, Math.max(7000, ((p.text?.length ?? 0) + 40) * 60));

type Shown = MiniPop & { key: number; leaving?: boolean };

/** A note's fade, and the closing of its room, in ms (matches the classes). */
const FADE = 500;
/** The gap between notes that come at the same moment. */
const SPACING = 700;

export function AtlasPops({
  pops,
  verse,
  chapter,
  playing,
}: {
  pops: MiniPop[];
  verse: number;
  /** The chapter read: a new one clears what is showing. */
  chapter: string;
  playing: boolean;
}) {
  const [shown, setShown] = useState<Shown[]>([]);
  const next = useRef(0);
  const seen = useRef(new Set<number>());
  const timers = useRef(new Map<number, number>());
  // the notes showing and not yet leaving, oldest first
  const live = useRef<number[]>([]);
  // notes waiting their turn, and when the next may come
  const queue = useRef<MiniPop[]>([]);
  const pump = useRef(0);

  const leave = useEffectEvent((key: number) => {
    if (!live.current.includes(key)) return;
    live.current = live.current.filter((k) => k !== key);
    window.clearTimeout(timers.current.get(key));
    setShown((s) =>
      s.map((p) => (p.key === key ? { ...p, leaving: true } : p)),
    );
    timers.current.set(
      key,
      window.setTimeout(() => {
        timers.current.delete(key);
        setShown((s) => s.filter((p) => p.key !== key));
      }, FADE),
    );
  });
  const reveal = useEffectEvent((p: MiniPop) => {
    const key = next.current++;
    // two at most: the oldest goes as the new one comes
    if (live.current.length >= 2) leave(live.current[0]);
    live.current = [...live.current, key];
    setShown((s) => [...s, { ...p, key }]);
    timers.current.set(
      key,
      window.setTimeout(() => leave(key), stay(p)),
    );
  });
  const drain = useEffectEvent(() => {
    const step = () => {
      const p = queue.current.shift();
      if (!p) {
        pump.current = 0;
        return;
      }
      reveal(p);
      pump.current = window.setTimeout(step, SPACING);
    };
    step();
  });
  const show = useEffectEvent((p: MiniPop) => {
    queue.current.push(p);
    if (!pump.current) drain();
  });

  // a new chapter: start again
  useEffect(() => {
    seen.current = new Set();
    const ts = timers.current;
    return () => {
      for (const t of ts.values()) window.clearTimeout(t);
      ts.clear();
      window.clearTimeout(pump.current);
      pump.current = 0;
      queue.current = [];
      live.current = [];
      setShown([]);
    };
  }, [chapter]);

  // the verse read brings up its notes, once each
  useEffect(() => {
    if (!playing) return;
    pops.forEach((p, i) => {
      if (p.at !== verse || seen.current.has(i)) return;
      seen.current.add(i);
      show(p);
    });
  }, [verse, pops, playing]);

  // the Atlas tells of the power over a place it went to
  useEffect(() => {
    const on = (e: Event) => show((e as CustomEvent<MiniPop>).detail);
    window.addEventListener(MINI_POP, on);
    return () => window.removeEventListener(MINI_POP, on);
  }, []);

  if (!shown.length) return null;
  return (
    <ol
      aria-live="polite"
      aria-label="Notes on the reading"
      className="atlas-pops cinema-hide pointer-events-none fixed inset-x-3 top-16 z-30 flex flex-col font-ui sm:inset-x-auto sm:left-5 sm:w-[21rem] md:[html[data-mini-open]:has([data-dodge]:not([hidden]))_&]:left-[calc(23rem+1.75rem)]"
    >
      {shown.map((p) => (
        // the room (rows 1fr, and the gap under it) opens and closes with
        // the fade, so the notes around it glide
        <li
          key={p.key}
          className={cn(
            "grid grid-rows-[1fr] pb-2 transition-[grid-template-rows,padding,opacity,translate] duration-500 ease-in-out starting:-translate-y-1.5 starting:grid-rows-[0fr] starting:pb-0 starting:opacity-0 motion-reduce:transition-opacity",
            p.leaving && "grid-rows-[0fr] pb-0 opacity-0",
          )}
        >
          <div className="min-h-0">
            <div
              className={cn(
                PANEL_FLOATING,
                "pointer-events-auto overflow-hidden bg-surface-raised/95 backdrop-blur-sm",
              )}
            >
              {p.image && (
                <ArtSwap img={p.image}>
                  {(img) => (
                    <Image
                      src={img.src}
                      alt={img.alt}
                      width={672}
                      height={378}
                      sizes="21rem"
                      className="aspect-video w-full object-cover"
                      style={{
                        objectPosition: img.focus
                          ? `${img.focus[0] * 100}% ${img.focus[1] * 100}%`
                          : undefined,
                      }}
                    />
                  )}
                </ArtSwap>
              )}
              <div className="px-3.5 py-2.5">
                <p className="type-ui-label-s text-ink-muted">{KIND[p.kind]}</p>
                {p.title && (
                  <p
                    className={cn(
                      "mt-0.5 text-ink",
                      p.kind === "scene"
                        ? "font-display text-lg leading-snug"
                        : "text-sm font-medium",
                    )}
                  >
                    {p.title}
                  </p>
                )}
                {p.text && (
                  <p className="mt-0.5 text-sm leading-snug text-ink-muted">
                    {p.text}
                  </p>
                )}
                {p.image && (
                  <p className="mt-0.5 text-xs leading-snug text-ink-muted">
                    {p.image.title}
                    {p.image.credit && ` · ${creditLine(p.image.credit)}`}
                  </p>
                )}
              </div>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
