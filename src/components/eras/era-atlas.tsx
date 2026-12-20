"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MlMap } from "maplibre-gl";
import Link from "@/components/myrtle/link";
import { useRouter } from "@/components/myrtle/nav-skeleton";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useNearView } from "@/lib/use-near-view";
import Image from "@/components/myrtle/media-image";
import { ArrowRight, MapPin, Maximize2, X } from "lucide-react";
import {
  addPatterns,
  mapStyle,
  NO_ROUTE,
  POWER_TINTS,
  themeColors,
  themeIsDark,
} from "@/components/atlas/map-style";
import { bordersUrl } from "@/lib/borders";
import type { EraId } from "@/lib/story";
import { PANEL_RAISED } from "@/lib/ui";
import { cn } from "@/lib/cn";

const noSub = () => () => {};

export type EraAtlasPlace = {
  name: string;
  lat: number;
  lon: number;
  /** How many of the era's ideas name it: the bigger, the more it matters. */
  weight: number;
  /** Its pin's size, 1 to 3, as on the Atlas (pinSize). */
  size: 1 | 2 | 3;
  href: string;
};

/**
 * An era's front door map: the era's powers drawn as on the Atlas, and the
 * places its ideas name, sized by how often. Fitted to those places. Page
 * scroll is left alone (cooperative gestures), as on the one sheets.
 */
export function EraAtlas({
  era,
  places,
  year,
  note,
  href,
  still,
}: {
  era: EraId;
  places: EraAtlasPlace[];
  /** The line under the map; a book's overview says its own (2026-12-08). */
  note?: string;
  /** Where "Open in the Atlas" goes; the era by default. */
  href?: string;
  /** The year its borders are drawn for, for the corner label. */
  year?: number;
  /**
   * The still of this map, made from our own map ahead of time
   * (scripts/assets/atlas-stills.ts), without "-parchment.webp" /
   * "-ink.webp". Given, the page shows it and the live map loads only in
   * full screen (Rob, 2026-12-13).
   */
  still?: string;
}) {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const near = useNearView(box);
  const [full, setFull] = useState(false);
  // ?atlas-still, used by the stills script, draws the live map in place so
  // it can be photographed
  const capture = useSyncExternalStore(
    noSub,
    () => location.search.includes("atlas-still"),
    () => false,
  );
  const stilled = !!still && !capture;
  const live = capture || (stilled ? full : near);
  const [failed, setFailed] = useState(false);
  const [legend, setLegend] = useState<
    { name: string; tone: number; dark: boolean }[]
  >([]);

  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", onKey);
    const was = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = was;
    };
  }, [full]);

  useEffect(() => {
    if (!live) return;
    let alive = true;
    let m: MlMap | undefined;
    let theme: MutationObserver | undefined;
    let realms: GeoJSON.FeatureCollection = NO_ROUTE;
    const data: GeoJSON.FeatureCollection = {
      type: "FeatureCollection",
      features: places.map((p, i) => ({
        type: "Feature",
        id: i,
        properties: {
          name: p.name,
          href: p.href,
          weight: p.weight,
          size: p.size,
        },
        geometry: { type: "Point", coordinates: [p.lon, p.lat] },
      })),
    };
    const addPlaces = () => {
      if (!m || m.getSource("era-places")) return;
      const c = themeColors();
      m.addSource("era-places", { type: "geojson", data });
      m.addLayer({
        id: "era-places",
        type: "circle",
        source: "era-places",
        paint: {
          // the Atlas's three sizes, so a place weighs the same everywhere
          "circle-radius": ["match", ["get", "size"], 3, 7, 2, 5, 3.5],
          "circle-color": c.ink,
          "circle-stroke-color": c.land,
          "circle-stroke-width": 1.5,
          "circle-opacity": 0.85,
        },
      });
      m.addLayer({
        id: "era-place-names",
        type: "symbol",
        source: "era-places",
        // the places named once stay dots, so the hill country can breathe
        filter: [
          "any",
          [">=", ["get", "size"], 2],
          [">=", ["get", "weight"], 2],
        ],
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Noto Sans Regular"],
          "text-size": ["match", ["get", "size"], 3, 14, 2, 12, 11],
          // the big names win a collision, then the era's own
          "symbol-sort-key": [
            "-",
            0,
            ["+", ["*", 100, ["get", "size"]], ["get", "weight"]],
          ],
          "text-offset": [0, 0.8],
          "text-anchor": "top",
          "text-padding": 3,
        },
        paint: {
          "text-color": c.ink,
          "text-halo-color": c.land,
          "text-halo-width": 1.5,
        },
      });
    };
    (async () => {
      const ml = await import("maplibre-gl");
      if (!alive || !box.current) return;
      const bounds = new ml.LngLatBounds();
      for (const p of places) bounds.extend([p.lon, p.lat]);
      m = new ml.Map({
        container: box.current,
        style: mapStyle(NO_ROUTE, realms),
        ...(places.length > 1
          ? { bounds, fitBoundsOptions: { padding: 48, maxZoom: 8 } }
          : { center: [35.2, 31.8], zoom: 6 }),
        minZoom: 2.5,
        maxZoom: 12,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        renderWorldCopies: false,
        cooperativeGestures: !full,
      });
      m.touchZoomRotate.disableRotation();
      addPatterns(m);
      m.addControl(
        new ml.NavigationControl({ showCompass: false }),
        "top-right",
      );
      m.addControl(
        new ml.AttributionControl({ compact: true }),
        "bottom-right",
      );
      m.on("style.load", addPlaces);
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
      m.on("error", (e) => {
        if (!m?.loaded() && /style|tiles/i.test(String(e.error?.message)))
          setFailed(true);
      });
      m.on("click", "era-places", (e) => {
        const href = e.features?.[0]?.properties?.href;
        if (href) router.push(href);
      });
      m.on("mouseenter", "era-places", () => {
        m!.getCanvas().style.cursor = "pointer";
      });
      m.on("mouseleave", "era-places", () => {
        m!.getCanvas().style.cursor = "";
      });
      m.once("load", () =>
        box.current
          ?.querySelector(".maplibregl-compact-show")
          ?.classList.remove("maplibregl-compact-show"),
      );
      theme = new MutationObserver(() =>
        m?.setStyle(mapStyle(NO_ROUTE, realms)),
      );
      theme.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "data-contrast"],
      });
      if (year !== undefined)
        fetch(bordersUrl(era))
          .then((r) => (r.ok ? r.json() : NO_ROUTE))
          .then((fc: GeoJSON.FeatureCollection) => {
            if (!alive) return;
            realms = fc;
            m?.setStyle(mapStyle(NO_ROUTE, fc));
          })
          .catch(() => {});
    })().catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      theme?.disconnect();
      m?.remove();
    };
    // made once per era, and again on opening full screen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [era, live]);

  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 border-t border-rule px-4 py-2.5 font-sans text-sm">
      <span className="text-ink-muted">
        {note ??
          `${places.length} places this era’s stories name; the larger, the more the Bible names it.`}
      </span>
      <Link
        href={href ?? `/atlas?era=${era}`}
        className="inline-flex items-center gap-1 font-medium text-ink link-underline"
      >
        <MapPin aria-hidden className="size-3.5" />
        Open in the Atlas
      </Link>
    </div>
  );

  if (stilled && !full)
    return (
      <div className={cn(PANEL_RAISED, "overflow-hidden")}>
        <button
          type="button"
          onClick={() => setFull(true)}
          aria-label={`Explore the map, ${places.length} places`}
          className="group relative block aspect-[4/3] w-full bg-map-land focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:aspect-[16/9]"
        >
          <Image
            src={`${still}-parchment.webp`}
            alt=""
            fill
            sizes="(min-width: 1024px) 60rem, 100vw"
            className="object-cover ink:hidden"
          />
          <Image
            src={`${still}-ink.webp`}
            alt=""
            fill
            sizes="(min-width: 1024px) 60rem, 100vw"
            className="hidden object-cover ink:block"
          />
          <span
            aria-hidden
            className="absolute top-2 right-2 grid size-9 place-items-center rounded-full bg-surface-raised/90 text-ink shadow-raised group-hover:bg-surface-raised"
          >
            <Maximize2 className="size-4" />
          </span>
          <span
            aria-hidden
            className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-ink px-4 py-2 font-sans text-sm font-medium whitespace-nowrap text-page shadow-raised group-hover:opacity-90"
          >
            Explore the map
            <ArrowRight className="size-4" />
          </span>
        </button>
        {footer}
      </div>
    );

  return (
    <div
      {...(full
        ? { role: "dialog", "aria-modal": true, "aria-label": "The map" }
        : {})}
      className={cn(
        full
          ? "fixed inset-0 z-[70] flex flex-col bg-surface-raised"
          : cn(PANEL_RAISED, "overflow-hidden"),
      )}
    >
      <div
        data-era-atlas
        className={cn(
          "relative bg-map-land",
          full ? "min-h-0 flex-1" : "aspect-[4/3] sm:aspect-[16/9]",
        )}
      >
        {full && (
          <button
            type="button"
            onClick={() => setFull(false)}
            aria-label="Close the map"
            className="absolute top-2 right-12 z-20 grid size-9 place-items-center rounded-full bg-surface-raised/90 text-ink shadow-raised hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-focus"
          >
            <X className="size-4" />
          </button>
        )}
        <div className="absolute inset-0">
          <div ref={box} className="size-full" />
        </div>
        {year !== undefined && (
          <p className="absolute top-2 left-2 z-10 rounded-full bg-surface-raised/90 px-2.5 py-0.5 type-ui-caption text-ink-muted shadow-raised">
            The powers about {year < 0 ? `${-year} BC` : `AD ${year}`}
          </p>
        )}
        {legend.length > 0 && (
          <ul
            aria-label="Powers on the map"
            className="absolute bottom-2 left-2 z-10 flex max-w-[calc(100%-3.5rem)] flex-col gap-1 rounded-md bg-surface-raised/90 px-2.5 py-2 type-ui-caption text-ink-muted shadow-raised"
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
                    style={{ borderColor: tint, backgroundColor: `${tint}55` }}
                  />
                  <span className="text-ink">{p.name}</span>
                </li>
              );
            })}
          </ul>
        )}
        {failed && (
          <p className="absolute inset-x-3 bottom-3 z-10 rounded-md bg-surface-raised/95 px-3 py-2 type-ui-caption text-ink-muted shadow-raised">
            The map could not load.
          </p>
        )}
      </div>
      {footer}
    </div>
  );
}
