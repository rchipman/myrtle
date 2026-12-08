"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MlMap } from "maplibre-gl";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Image as Picture,
  Lightbulb,
  Map as MapIcon,
  X,
} from "lucide-react";
import type { BookArtImage } from "@/lib/content/schema";
import { cn } from "@/lib/cn";
import { sourceName } from "@/components/myrtle/outside-picture";
import { PictureLightbox } from "@/components/myrtle/picture-lightbox";
import { shownPicture } from "@/components/myrtle/art-swap";
import { useHideNudity } from "@/lib/prefs";
import { useReaderPanel } from "./reader-shell";
import {
  addBookLayers,
  chapterBounds,
  focusOn,
  showChapter,
} from "@/components/atlas/book-layers";
import {
  addPatterns,
  mapStyle,
  NO_ROUTE,
  POWER_TINTS,
  themeIsDark,
} from "@/components/atlas/map-style";
import { loadBook } from "@/components/atlas/load-book";
import type { AtlasBook } from "@/components/atlas/types";
import { atlasBookHref } from "@/lib/atlas-href";
import { BORDER_YEARS, bordersUrl } from "@/lib/borders";
import type { EraId } from "@/lib/story";

/** Each era's borders, fetched once. */
const realms = new Map<EraId, Promise<GeoJSON.FeatureCollection>>();
function loadRealms(era: EraId) {
  let got = realms.get(era);
  if (!got) {
    got = fetch(bordersUrl(era)).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<GeoJSON.FeatureCollection>;
    });
    got.catch(() => realms.delete(era));
    realms.set(era, got);
  }
  return got;
}

/** "about 1800 BC" */
const aboutYear = (y: number) => (y < 0 ? `about ${-y} BC` : `about AD ${y}`);

/**
 * The chapter on a small live map, docked at the foot of the reader's panel
 * on a wide screen, under what the panel shows (Rob, 2026-12-07: "split the
 * panel and put the map sticky on the bottom"): the places this chapter names,
 * the book's key events so far, and what was named before, faint. Shown when a
 * place's entry opens or an "On the map" link asks; closed with its X.
 * Where the chapter's era has borders, its powers are drawn as on the Atlas
 * (Rob: "open with powers for the era on as well (if applicable)").
 */
export function ChapterMap({
  book,
  chapter,
  title,
  era,
}: {
  /** Myrtle's id for the book ("genesis"). */
  book: string;
  chapter: number;
  /** "Genesis 4". */
  title: string;
  /** The chapter's era (src/lib/content/name-reach.ts), for its powers. */
  era?: EraId;
}) {
  const panel = useReaderPanel();
  const ask = panel?.map ?? null;
  const open = Boolean(ask);
  const focus = ask?.focus ?? null;
  // while listening, a picture over the map; the last stays to fade out
  const picture = panel?.picture ?? null;
  const idea = panel?.idea ?? null;
  const [last, setLast] = useState<BookArtImage | null>(null);
  if (picture && picture !== last) setLast(picture);
  // the swap, when the reader hides artworks with nudity (art-swap.tsx)
  const hideNudity = useHideNudity();
  const shown = last && shownPicture(last, hideNudity);
  const [data, setData] = useState<AtlasBook | null>(null);
  const [failed, setFailed] = useState(false);
  // the powers in view, as on an era's map (Rob, 2026-12-08: "put the powers
  // legend on the map here as well")
  const [legend, setLegend] = useState<
    { name: string; tone: number; dark: boolean }[]
  >([]);
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    loadBook(book).then(
      (b) => alive && setData(b),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [open, book]);

  // the map itself, made once the book is in and the dock is open
  useEffect(() => {
    if (!open || !data || !box.current) return;
    let alive = true;
    let m: MlMap | undefined;
    let theme: MutationObserver | undefined;
    const fit = { padding: 36, maxZoom: 8, duration: 0 };
    (async () => {
      const year = era ? BORDER_YEARS[era] : undefined;
      const [ml, powers] = await Promise.all([
        import("maplibre-gl"),
        // without borders the map still works
        era && year !== undefined
          ? loadRealms(era).catch(() => NO_ROUTE)
          : NO_ROUTE,
      ]);
      if (!alive || !box.current) return;
      const style = () => mapStyle(NO_ROUTE, powers);
      const bounds = chapterBounds(data, chapter);
      m = new ml.Map({
        container: box.current,
        style: style(),
        ...(bounds
          ? { bounds, fitBoundsOptions: fit }
          : { center: [35.2, 31.8], zoom: 5 }),
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        renderWorldCopies: false,
      });
      m.touchZoomRotate.disableRotation();
      addPatterns(m);
      m.addControl(
        new ml.AttributionControl({ compact: true }),
        "bottom-right",
      );
      m.on("style.load", () => addBookLayers(m!, data, chapter));
      m.on("idle", () => {
        if (!m?.getLayer("empires")) return;
        const dark = themeIsDark();
        const seen = new Map<string, number>();
        for (const f of m.queryRenderedFeatures({ layers: ["empires"] })) {
          const name = f.properties?.name;
          if (name && !seen.has(name)) seen.set(name, f.properties?.tone ?? 0);
        }
        const next = [...seen].map(([name, tone]) => ({ name, tone, dark }));
        setLegend((old) =>
          JSON.stringify(old) === JSON.stringify(next) ? old : next,
        );
      });
      m.once("load", () => {
        // framed again now the dock has its size
        m!.resize();
        if (bounds) m!.fitBounds(bounds, fit);
        // the credit starts folded: the (i) opens it
        box.current
          ?.querySelector(".maplibregl-compact-show")
          ?.classList.remove("maplibregl-compact-show");
      });
      theme = new MutationObserver(() => m?.setStyle(style()));
      theme.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "data-contrast"],
      });
      map.current = m;
    })();
    return () => {
      alive = false;
      theme?.disconnect();
      m?.remove();
      map.current = null;
    };
  }, [open, data, chapter, era]);

  // the place or event asked for: marked, and in view
  useEffect(() => {
    const m = map.current;
    if (!m || !data) return;
    const mark = () => {
      showChapter(m, chapter);
      focusOn(m, data, focus);
      const p =
        data.places.find((x) => x.id === focus) ??
        data.events.find((x) => x.id === focus);
      if (p && !m.getBounds().contains([p.lon, p.lat]))
        m.easeTo({ center: [p.lon, p.lat] });
    };
    if (m.getLayer("book-now")) mark();
    else m.once("idle", mark);
  }, [focus, data, chapter]);

  if (!open) return null;
  const year = era ? BORDER_YEARS[era] : undefined;
  const here = data
    ? data.places.filter((p) => p.verses[chapter]).length +
      data.events.filter((e) => e.chapter === chapter).length
    : 1;
  return (
    <section
      aria-label={`${title} on the map`}
      className="hidden shrink-0 border-t border-rule bg-surface-raised lg:block"
    >
      <header className="flex items-center gap-2 py-1 pr-1.5 pl-5">
        {picture ? (
          <Picture aria-hidden className="size-4 shrink-0 text-ink-muted" />
        ) : (
          <MapIcon aria-hidden className="size-4 shrink-0 text-ink-muted" />
        )}
        <h2 className="min-w-0 flex-1 truncate type-ui-label text-ink">
          {picture ? "The scene" : "On the map"}
        </h2>
        {/* a picture has nothing to open in the Atlas (Rob, 2026-12-07) */}
        {!picture && (
          <Link
            href={atlasBookHref(book, chapter, focus ?? undefined)}
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 type-ui-caption text-ink underline decoration-rule-strong underline-offset-2 hover:decoration-ink"
          >
            Open the Atlas
            <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        )}
        <button
          type="button"
          onClick={panel?.closeMap}
          aria-label={picture ? "Close the picture and map" : "Close the map"}
          className="grid size-8 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
        >
          <X aria-hidden className="size-4" />
        </button>
      </header>
      <div className="relative h-64 bg-map-land">
        {/* MapLibre makes its container position: relative, so it fills a box */}
        <div ref={box} className="size-full" />
        {year !== undefined &&
          (legend.length > 0 ? (
            // the dock is short: the legend folds into its heading
            <details
              open
              className="group absolute top-2 left-2 max-w-[calc(100%-1rem)] rounded-xl bg-surface-raised/90 type-ui-caption text-ink-muted shadow-raised"
            >
              <summary className="flex cursor-pointer list-none items-center gap-1 rounded-xl px-2 py-0.5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
                Powers {aboutYear(year)}
                <ChevronDown
                  aria-hidden
                  className="size-3.5 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                />
              </summary>
              <ul
                aria-label="Powers on the map"
                className="grid max-h-[5.5rem] gap-0.5 overflow-y-auto px-2 pt-0.5 pb-1.5"
              >
                {legend.map((p) => {
                  const tint =
                    POWER_TINTS[p.dark ? "ink" : "paper"][p.tone] ??
                    POWER_TINTS.paper[0];
                  return (
                    <li key={p.name} className="flex items-center gap-1.5">
                      <span
                        aria-hidden
                        className="size-3 shrink-0 rounded-[3px] border border-dashed"
                        style={{
                          borderColor: tint,
                          backgroundColor: `${tint}55`,
                        }}
                      />
                      <span className="text-ink">{p.name}</span>
                    </li>
                  );
                })}
              </ul>
            </details>
          ) : (
            <p className="pointer-events-none absolute top-2 left-2 rounded-full bg-surface-raised/90 px-2 py-0.5 type-ui-caption text-ink-muted">
              Powers {aboutYear(year)}
            </p>
          ))}
        {(failed || (data && here === 0)) && (
          <p className="absolute inset-x-3 bottom-3 rounded-md bg-surface-raised/95 px-3 py-2 type-ui-caption text-ink-muted shadow-raised">
            {failed
              ? "The map could not load."
              : "This chapter names no place we can pin. The faint dots are the places named before it."}
          </p>
        )}
        {shown && (
          <figure
            aria-hidden={!picture}
            className={cn(
              "absolute inset-0 z-10 overflow-hidden bg-surface-sunken transition-opacity duration-700 ease-in-out motion-reduce:transition-none",
              picture ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            <Image
              key={shown.src}
              src={shown.src}
              alt={shown.alt}
              fill
              sizes="(min-width: 80rem) 24rem, 22rem"
              style={{
                objectPosition: `${(shown.focus?.[0] ?? 0.5) * 100}% ${(shown.focus?.[1] ?? 0.5) * 100}%`,
              }}
              className="follow-in object-cover"
            />
            <PictureLightbox img={shown} tabIndex={picture ? undefined : -1} />
            <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent px-3 pt-6 pb-2 type-ui-caption text-white/90">
              <span className="line-clamp-2">{shown.title}.</span>
              <span className="text-white/75">
                {shown.credit}, via{" "}
                <a
                  href={shown.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  tabIndex={picture ? undefined : -1}
                  className="underline decoration-white/50 underline-offset-2 hover:decoration-white"
                >
                  {sourceName(shown.sourceUrl)}
                </a>
              </span>
            </figcaption>
          </figure>
        )}
      </div>
      {idea && (
        <Link
          key={idea.href}
          href={idea.href}
          className="follow-in flex items-center gap-2 border-t border-rule px-5 py-2.5 hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus"
        >
          <Lightbulb aria-hidden className="size-4 shrink-0 text-ink-muted" />
          <span className="min-w-0 flex-1">
            <span className="block type-ui-caption text-ink-muted">
              {idea.card ? "Key idea · collect the card" : "Key idea"}
            </span>
            <span className="block truncate type-ui-label text-ink underline decoration-rule-strong underline-offset-4">
              {idea.title}
            </span>
          </span>
          <ArrowRight aria-hidden className="size-4 shrink-0 text-ink-muted" />
        </Link>
      )}
    </section>
  );
}
