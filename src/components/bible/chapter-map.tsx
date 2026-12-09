"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MlMap, Marker } from "maplibre-gl";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
import { READ_SCENE, type ReadScene } from "./reading-scene";
import { Portrait } from "@/components/myrtle/portrait";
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
  medals = {},
}: {
  /** Myrtle's id for the book ("genesis"). */
  book: string;
  chapter: number;
  /** "Genesis 4". */
  title: string;
  /** The chapter's era (src/lib/content/name-reach.ts), for its powers. */
  era?: EraId;
  /** Each named place's medallion (lib/content/chapter-scenes.ts), shown
   * while the verse naming it is read aloud, as on the Atlas. */
  medals?: Record<string, string>;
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
  const [live, setLive] = useState<MlMap | null>(null);
  // the powers key, kept clear when the map closes in on a place
  const key = useRef<HTMLDetailsElement>(null);
  // whether the map has closed in on a place read of
  const closed = useRef(false);
  // the places drawn as medallions just now, left off the map's own dots
  const hidden = useRef<string[]>([]);
  // the verse being read aloud, 0 when the reading is still
  const [verse, setVerse] = useState(0);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<ReadScene>).detail;
      setVerse(d.playing ? d.verse : 0);
    };
    window.addEventListener(READ_SCENE, on);
    return () => window.removeEventListener(READ_SCENE, on);
  }, []);
  // the places that verse names: each a medallion on the map, grown in with
  // the Atlas's spring (globals.css .chapter-medal)
  const named = (verse && data ? data.places : [])
    .filter((p) => medals[p.id] && p.verses[chapter]?.includes(verse))
    .map((p) => p.id);
  const namedKey = named.join(" ");
  const still = verse === 0;
  // once the powers key is up, the chapter is framed again below it: the
  // middle of the map is between the key's foot and the map's (Rob,
  // 2026-12-08)
  const keyed = legend.length > 0;
  useEffect(() => {
    if (!live || !data || !keyed || closed.current) return;
    const whole = chapterBounds(data, chapter);
    if (!whole) return;
    live.fitBounds(whole, {
      duration: 0,
      maxZoom: 8,
      padding: {
        top: (key.current?.offsetHeight ?? 0) + 16,
        bottom: 36,
        left: 36,
        right: 36,
      },
    });
  }, [live, data, keyed, chapter]);
  const [medalPins, setMedalPins] = useState<{ id: string; el: HTMLElement }[]>(
    [],
  );
  useEffect(() => {
    if (!live || !data) return;
    const ids = namedKey ? namedKey.split(" ") : [];
    const made: Marker[] = [];
    let alive = true;
    import("maplibre-gl").then((ml) => {
      if (!alive) return;
      const pins = ids.flatMap((id) => {
        const p = data.places.find((x) => x.id === id);
        if (!p) return [];
        // the marker's own element carries MapLibre's placing transform, so
        // the pop runs on the medallion inside it; the medallion sits on the
        // place, in place of its dot, with its own name beside it
        const el = document.createElement("div");
        made.push(
          new ml.Marker({ element: el, anchor: "left", offset: [-24, 0] })
            .setLngLat([p.lon, p.lat])
            .addTo(live),
        );
        return [{ id, el }];
      });
      setMedalPins(pins);
      hidden.current = ids;
      showChapter(live, chapter, ids);
      // the map closes in on the places read of (Rob, 2026-12-08: "it should
      // pan and zoom to the medallion"), clear of the powers key on top and
      // with room for the medallion on the left; when the reading stops it
      // goes back to the whole chapter
      const at = ids.flatMap((id) => {
        const p = data.places.find((x) => x.id === id);
        return p ? [[p.lon, p.lat] as [number, number]] : [];
      });
      const top = (key.current?.offsetHeight ?? 0) + 16;
      const calm = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const move = { duration: calm ? 0 : 1400, essential: false };
      // room on the right for the longest name beside its medallion
      const name = Math.max(
        0,
        ...ids.map(
          (id) => data.places.find((x) => x.id === id)?.name.length ?? 0,
        ),
      );
      if (at.length) {
        closed.current = true;
        const lon = at.map((a) => a[0]);
        const lat = at.map((a) => a[1]);
        live.fitBounds(
          [
            [Math.min(...lon), Math.min(...lat)],
            [Math.max(...lon), Math.max(...lat)],
          ],
          {
            ...move,
            maxZoom: 6.5,
            padding: { top, bottom: 36, left: 36, right: 48 + name * 10 },
          },
        );
      } else if (still && closed.current) {
        closed.current = false;
        const whole = chapterBounds(data, chapter);
        if (whole)
          live.fitBounds(whole, {
            ...move,
            padding: { top, bottom: 36, left: 36, right: 36 },
            maxZoom: 8,
          });
      }
    });
    return () => {
      alive = false;
      for (const mk of made) mk.remove();
      hidden.current = [];
      if (live.getLayer("book-now")) showChapter(live, chapter);
    };
  }, [live, data, namedKey, still, chapter]);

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
      setLive(m);
    })();
    return () => {
      alive = false;
      theme?.disconnect();
      m?.remove();
      map.current = null;
      setLive(null);
    };
  }, [open, data, chapter, era]);

  // the place or event asked for: marked, and in view
  useEffect(() => {
    const m = map.current;
    if (!m || !data) return;
    const mark = () => {
      showChapter(m, chapter, hidden.current);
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
        {medalPins.map(
          ({ id, el }) =>
            named.includes(id) &&
            createPortal(
              <span className="flex items-center gap-1.5">
                <span className="chapter-medal block">
                  <Portrait
                    id={medals[id]}
                    alt=""
                    size={48}
                    variant="medallion"
                  />
                </span>
                <span className="chapter-medal-name rounded-sm bg-surface-raised px-2 py-0.5 font-display text-base whitespace-nowrap text-ink shadow-raised">
                  {data?.places.find((p) => p.id === id)?.name}
                </span>
              </span>,
              el,
              id,
            ),
        )}
        {year !== undefined &&
          (legend.length > 0 ? (
            // the dock is short: the legend folds into its heading
            <details
              ref={key}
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
