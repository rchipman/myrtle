"use client";
/**
 * The Atlas's timeline, docked along the bottom of the map. The lower row is
 * the eras of the grand story in order: choosing one keeps that part of the
 * story's places bright and fades the rest; "All" shows everything. Eras
 * with no places in the books so far stay on the line, muted, so the whole
 * story is in view. It is a radio group: the arrow keys move between the
 * eras that have places. Ordered by the story, not by year: early dates are
 * disputed.
 *
 * Where an era has a story of its own to tell (two or more sessions of The
 * Whole Story, or a journey), choosing it opens that era's own timeline
 * above the row: its moments in story order, and its journeys. Pointing at a
 * moment lights its places on the map and shows its recap; choosing it
 * frames them and opens it in the side panel.
 */
import Image from "next/image";
import { Route } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { portraitSrc } from "@/lib/art";
import { bookArt } from "@/lib/book-art";
import type { BookArtSlotKey } from "@/lib/content/schema";
import { getScene, sceneSrc } from "@/lib/scenes";
import { ERAS, type EraId } from "@/lib/story";
import { cn } from "@/lib/cn";
import type { AtlasJourney, AtlasMoment } from "./types";

type Stop = { id: EraId | null; label: string; count: number };

/**
 * Each era's medallion: the portrait of the person who leads it where there
 * is one, else a circle cut from the era's scene. In the theme's monochrome
 * until chosen or pointed at, then in colour.
 */
const ERA_ART: Partial<
  Record<EraId, { portrait: string } | { scene: string }>
> = {
  creation: { scene: "scene-creation" },
  patriarchs: { portrait: "abraham" },
  exodus: { portrait: "moses" },
  "conquest-judges": { portrait: "ruth" },
  kingdom: { portrait: "david" },
  "divided-kingdom": { portrait: "placeholder-place-israel" },
  exile: { scene: "scene-exile" },
  return: { portrait: "jerusalem" },
  jesus: { portrait: "jesus" },
  "early-church": { portrait: "paul" },
};

/**
 * Each era's openly licensed twin, from the opened books' pictures, shown in
 * its place when the reader has AI art hidden (Rob, 2026-12-07).
 */
const ERA_PLAIN: Partial<Record<EraId, [string, BookArtSlotKey]>> = {
  creation: ["genesis", "hero"], // Cole, The Garden of Eden
  patriarchs: ["genesis", "setting"], // the Aamu at Beni Hasan
  exodus: ["exodus", "author"], // Champaigne, Moses
  "conquest-judges": ["ruth", "hero"], // Poussin, Summer
  kingdom: ["1-chronicles", "hero"], // Honthorst, David with his harp
  "divided-kingdom": ["2-kings", "hero"], // Angeli, Elijah taken up
  exile: ["daniel", "setting"], // a lion from Babylon's Processional Way
  return: ["nehemiah", "hero"], // Doré, Nehemiah views the walls
  jesus: ["matthew", "hero"], // Claude, The Sermon on the Mount
  "early-church": ["romans", "author"], // Rembrandt, The Apostle Paul
};

function EraArt({ era, on }: { era: EraId | null; on: boolean }) {
  const art = era ? ERA_ART[era] : null;
  const at = era ? ERA_PLAIN[era] : undefined;
  const plain = at ? bookArt(...at)?.image : undefined;
  const scene = art && "scene" in art ? getScene(art.scene) : undefined;
  const src = !art
    ? null
    : "portrait" in art
      ? portraitSrc(art.portrait, "face")
      : scene
        ? sceneSrc(scene.id)
        : null;
  return (
    <span
      aria-hidden
      className={cn(
        "relative block size-9 shrink-0 rounded-full bg-[var(--medallion-canvas)] p-[2px] transition-shadow",
        on
          ? "shadow-[0_0_0_2px_var(--surface-raised),0_0_0_4px_var(--ink)]"
          : "shadow-[0_0_0_1px_var(--rule-strong)]",
      )}
    >
      {src ? (
        <Image
          src={src}
          alt=""
          width={36}
          height={36}
          sizes="40px"
          data-on={on || undefined}
          style={
            scene
              ? {
                  objectPosition: `${scene.focus[0] * 100}% ${scene.focus[1] * 100}%`,
                }
              : undefined
          }
          className="atlas-era-art block size-full rounded-full object-cover"
        />
      ) : null}
      {src && plain && (
        <Image
          src={plain.src}
          alt=""
          width={36}
          height={36}
          sizes="40px"
          data-on={on || undefined}
          data-ai-art-alt
          style={{
            objectPosition: `${(plain.focus?.[0] ?? 0.5) * 100}% ${(plain.focus?.[1] ?? 0.5) * 100}%`,
          }}
          className="atlas-era-art absolute inset-[2px] block size-[calc(100%-4px)] rounded-full object-cover"
        />
      )}
      {!src && (
        // "All": the whole story, a plain ring
        <span className="grid size-full place-items-center rounded-full bg-surface-sunken">
          <span
            className={cn(
              "block size-2.5 rounded-full",
              on ? "bg-ink" : "border-2 border-ink",
            )}
          />
        </span>
      )}
    </span>
  );
}

/** Eras with a timeline of their own: enough moments, or a journey. */
export function hasTrack(
  era: EraId | null,
  moments: AtlasMoment[],
  journeys: AtlasJourney[],
) {
  if (!era) return false;
  return (
    moments.filter((m) => m.era === era).length >= 2 ||
    journeys.some((j) => j.era === era)
  );
}

const smooth = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

export function AtlasTimeline({
  counts,
  era,
  onEra,
  moments,
  moment,
  onMoment,
  onPreview,
  journeys,
  journey,
  onJourney,
  className,
}: {
  /** Places on the map in each era. */
  counts: Map<EraId, number>;
  era: EraId | null;
  onEra: (era: EraId | null) => void;
  moments: AtlasMoment[];
  moment: string | null;
  onMoment: (id: string | null) => void;
  /** A moment pointed at (null when the pointer leaves). */
  onPreview: (id: string | null) => void;
  journeys: AtlasJourney[];
  journey: string | null;
  onJourney: (id: string | null) => void;
  className?: string;
}) {
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  const stops: Stop[] = [
    { id: null, label: "All", count: total },
    ...ERAS.map((e) => ({
      id: e.id,
      label: e.label,
      count: counts.get(e.id) ?? 0,
    })),
  ];
  const live = stops.filter((s) => s.count > 0);
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const strip = useRef<HTMLDivElement>(null);

  // Where the row scrolls (phones), keep the chosen era in view.
  useEffect(() => {
    const box = strip.current;
    const b = refs.current.get(era ?? "all");
    if (!box || !b || box.scrollWidth <= box.clientWidth) return;
    const at = (b.parentElement as HTMLElement).offsetLeft;
    box.scrollTo({
      left: at - (box.clientWidth - b.offsetWidth) / 2,
      behavior: smooth(),
    });
  }, [era]);

  const move = (by: number) => {
    const at = live.findIndex((s) => s.id === era);
    const next = live[(at + by + live.length) % live.length];
    onEra(next.id);
    refs.current.get(next.id ?? "all")?.focus();
  };

  const open = hasTrack(era, moments, journeys);
  const label = ERAS.find((e) => e.id === era)?.label;

  return (
    <div
      className={cn(
        "rounded-xl border border-rule bg-surface-raised/95 shadow-raised backdrop-blur-sm",
        className,
      )}
    >
      {open && era && (
        <EraTrack
          key={era}
          label={label!}
          moments={moments.filter((m) => m.era === era)}
          moment={moment}
          onMoment={onMoment}
          onPreview={onPreview}
          journeys={journeys.filter((j) => j.era === era)}
          journey={journey}
          onJourney={onJourney}
        />
      )}
      <div
        ref={strip}
        role="radiogroup"
        aria-label="Part of the story"
        onKeyDown={(e) => {
          const by =
            e.key === "ArrowRight" || e.key === "ArrowDown"
              ? 1
              : e.key === "ArrowLeft" || e.key === "ArrowUp"
                ? -1
                : 0;
          if (!by) return;
          e.preventDefault();
          move(by);
        }}
        className="atlas-timeline overflow-x-auto"
      >
        <ol className="relative flex min-w-max items-start justify-between px-2 pt-2.5 pb-1.5">
          {/* the line the stops sit on, from the first dot to the last */}
          <span
            aria-hidden
            className="absolute top-[1.75rem] right-10 left-8 h-px bg-rule-strong"
          />
          {stops.map((s) => {
            const on = s.id === era;
            const empty = s.count === 0;
            return (
              <li key={s.id ?? "all"} className="relative">
                <button
                  ref={(b) => {
                    if (b) refs.current.set(s.id ?? "all", b);
                  }}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-disabled={empty || undefined}
                  tabIndex={on ? 0 : -1}
                  onClick={() => !empty && onEra(s.id)}
                  title={
                    empty
                      ? "No places from the books so far"
                      : `${s.count} ${s.count === 1 ? "place" : "places"}`
                  }
                  className={cn(
                    "group flex w-[5.25rem] flex-col items-center gap-1 rounded-sm px-1 pb-0.5 focus-visible:outline-2 focus-visible:outline-focus",
                    empty ? "cursor-default" : "cursor-pointer",
                    s.id === null && "w-14",
                  )}
                >
                  {empty ? (
                    <span
                      aria-hidden
                      className="grid size-9 place-items-center"
                    >
                      <span className="block size-3 rounded-full border border-dashed border-rule-strong bg-surface-raised" />
                    </span>
                  ) : (
                    <EraArt era={s.id} on={on} />
                  )}
                  <span
                    className={cn(
                      "text-center font-ui text-[0.6875rem] leading-tight text-balance",
                      on
                        ? "font-semibold text-ink"
                        : empty
                          ? "text-ink-muted/70"
                          : "text-ink group-hover:underline",
                    )}
                  >
                    {s.label}
                  </span>
                  <span className="sr-only">
                    {empty
                      ? ", no places yet"
                      : `, ${s.count} ${s.count === 1 ? "place" : "places"}`}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/** One era's own timeline: its moments in story order, and its journeys. */
function EraTrack({
  label,
  moments,
  moment,
  onMoment,
  onPreview,
  journeys,
  journey,
  onJourney,
}: {
  label: string;
  moments: AtlasMoment[];
  moment: string | null;
  onMoment: (id: string | null) => void;
  onPreview: (id: string | null) => void;
  journeys: AtlasJourney[];
  journey: string | null;
  onJourney: (id: string | null) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const items = useRef(new Map<string, HTMLButtonElement>());
  /** The moment pointed at, and where its card sits (px from the left). */
  const [tip, setTip] = useState<{ m: AtlasMoment; x: number } | null>(null);

  useEffect(() => {
    const b = moment ? items.current.get(moment) : null;
    b?.scrollIntoView({
      block: "nearest",
      inline: "center",
      behavior: smooth(),
    });
  }, [moment]);

  const point = (m: AtlasMoment | null, b?: HTMLElement) => {
    onPreview(m?.id ?? null);
    if (!m || !b || !box.current) return setTip(null);
    const r = b.getBoundingClientRect();
    const o = box.current.getBoundingClientRect();
    const half = 144; // half the card's width
    setTip({
      m,
      x: Math.max(
        half + 8,
        Math.min(o.width - half - 8, r.left + r.width / 2 - o.left),
      ),
    });
  };

  return (
    <div
      ref={box}
      className="relative border-b border-rule px-3 pt-2 pb-1"
      onPointerLeave={() => point(null)}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="type-ui-overline text-ink-muted">
          {label}
          {moments.length > 0 && (
            <span className="normal-case">
              {" "}
              · {moments.length} {moments.length === 1 ? "moment" : "moments"}
            </span>
          )}
        </h2>
        {journeys.length > 0 && (
          <ul aria-label="Journeys" className="flex flex-wrap gap-1.5">
            {journeys.map((j) => (
              <li key={j.id}>
                <button
                  type="button"
                  aria-pressed={j.id === journey}
                  onClick={() => onJourney(j.id === journey ? null : j.id)}
                  className={cn(
                    "inline-flex h-7 items-center gap-1 rounded-full border px-2.5 type-ui-caption focus-visible:outline-2 focus-visible:outline-focus",
                    j.id === journey
                      ? "border-ink bg-ink text-page"
                      : "border-rule-strong text-ink hover:bg-surface-sunken",
                  )}
                >
                  <Route aria-hidden className="size-3.5" />
                  {j.title}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {moments.length > 0 && (
        <div className="atlas-timeline overflow-x-auto">
          <ol
            aria-label={`${label}, in story order`}
            className="relative flex min-w-max justify-between gap-1 pt-2 pb-1"
          >
            <span
              aria-hidden
              className="absolute top-[0.9375rem] right-12 left-12 h-px border-t border-dashed border-ink/40"
            />
            {moments.map((m, i) => {
              const on = m.id === moment;
              const none = m.places.length === 0;
              return (
                <li key={m.id} className="relative">
                  <button
                    ref={(b) => {
                      if (b) items.current.set(m.id, b);
                    }}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onMoment(on ? null : m.id)}
                    onPointerEnter={(e) =>
                      e.pointerType === "mouse" && point(m, e.currentTarget)
                    }
                    onFocus={(e) => point(m, e.currentTarget)}
                    onBlur={() => point(null)}
                    className="group flex w-[7.25rem] flex-col items-center gap-1 rounded-sm px-1 pb-0.5 focus-visible:outline-2 focus-visible:outline-focus"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-4 place-items-center rounded-full border font-ui text-[0.5625rem] leading-none tabular-nums",
                        on
                          ? "border-ink bg-ink text-page"
                          : none
                            ? "border-dashed border-rule-strong bg-surface-raised text-ink-muted"
                            : "border-ink bg-surface-raised text-ink group-hover:bg-surface-sunken",
                      )}
                    >
                      {i + 1}
                    </span>
                    <span
                      className={cn(
                        "line-clamp-2 text-center font-reading text-[0.8125rem] leading-tight text-balance",
                        on ? "font-semibold text-ink" : "text-ink",
                        "group-hover:underline",
                      )}
                    >
                      {m.title}
                    </span>
                    <span className="sr-only">
                      {none
                        ? ", no places on the map"
                        : `, ${m.places.length} ${m.places.length === 1 ? "place" : "places"}`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}
      {tip && (
        <div
          aria-hidden
          style={{ left: tip.x }}
          className="pointer-events-none absolute bottom-full mb-2 w-72 -translate-x-1/2 rounded-lg border border-rule bg-surface-raised p-3 shadow-raised"
        >
          <p className="font-reading text-base leading-snug text-ink">
            {tip.m.title}
          </p>
          <p className="mt-1 line-clamp-4 type-ui-caption text-ink-muted">
            {tip.m.recap}
          </p>
          <p className="mt-1.5 type-ui-caption text-ink">
            {tip.m.places.length
              ? `${tip.m.places.length} ${tip.m.places.length === 1 ? "place" : "places"} lit on the map`
              : "No places on the map for this one"}
          </p>
        </div>
      )}
    </div>
  );
}
