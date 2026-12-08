"use client";
/**
 * Notes that come up on the Atlas while the mini reader reads a chapter, and
 * go again (Rob, 2026-12-08: "like VHS pop-up video, but maybe not as
 * cutesy"): a scene beginning, a fact about it, a picture of it, a word it
 * uses, and the power over a place the map goes to. Two at most; each stays
 * long enough to read, and a newer one moves the oldest on.
 */
import Image from "next/image";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ArtSwap } from "@/components/myrtle/art-swap";
import { cn } from "@/lib/cn";
import { MINI_POP, type MiniPop } from "@/lib/mini-reader";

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

  const leave = useEffectEvent((key: number) => {
    setShown((s) =>
      s.map((p) => (p.key === key ? { ...p, leaving: true } : p)),
    );
    window.setTimeout(
      () => setShown((s) => s.filter((p) => p.key !== key)),
      400,
    );
  });
  const show = useEffectEvent((p: MiniPop) => {
    const key = next.current++;
    setShown((s) => {
      const live = s.filter((x) => !x.leaving);
      // two at most: the oldest goes
      if (live.length >= 2) window.setTimeout(() => leave(live[0].key), 0);
      return [...s, { ...p, key }];
    });
    timers.current.set(
      key,
      window.setTimeout(() => leave(key), stay(p)),
    );
  });

  // a new chapter: start again
  useEffect(() => {
    seen.current = new Set();
    const ts = timers.current;
    return () => {
      for (const t of ts.values()) window.clearTimeout(t);
      ts.clear();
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
      className="pointer-events-none fixed inset-x-3 top-16 z-30 flex flex-col gap-2 font-ui sm:inset-x-auto sm:left-5 sm:w-[21rem] md:[html[data-mini-open]:has([data-dodge]:not([hidden]))_&]:left-[calc(23rem+1.75rem)]"
    >
      {shown.map((p) => (
        <li
          key={p.key}
          className={cn(
            "pointer-events-auto overflow-hidden rounded-xl border border-rule bg-surface-raised/95 shadow-raised backdrop-blur-sm transition-[opacity,translate] duration-400 ease-out starting:-translate-y-1 starting:opacity-0",
            p.leaving && "-translate-y-1 opacity-0",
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
            <p className="type-ui-overline text-ink-muted">{KIND[p.kind]}</p>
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
                {p.image.credit && ` · ${p.image.credit}`}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
