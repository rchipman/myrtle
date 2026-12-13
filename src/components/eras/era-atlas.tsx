"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MlMap } from "maplibre-gl";
import Link from "@/components/myrtle/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useNearView } from "@/lib/use-near-view";
import { MapPin } from "lucide-react";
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

export type EraAtlasPlace = {
  name: string;
  lat: number;
  lon: number;
  /** How many of the era's ideas name it: the bigger, the more it matters. */
  weight: number;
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
}: {
  era: EraId;
  places: EraAtlasPlace[];
  /** The line under the map; a book's overview says its own (2026-12-08). */
  note?: string;
  /** Where "Open in the Atlas" goes; the era by default. */
  href?: string;
  /** The year its borders are drawn for, for the corner label. */
  year?: number;
}) {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const near = useNearView(box);
  const [failed, setFailed] = useState(false);
  const [legend, setLegend] = useState<
    { name: string; tone: number; dark: boolean }[]
  >([]);

  useEffect(() => {
    if (!near) return;
    let alive = true;
    let m: MlMap | undefined;
    let theme: MutationObserver | undefined;
    let realms: GeoJSON.FeatureCollection = NO_ROUTE;
    const data: GeoJSON.FeatureCollection = {
      type: "FeatureCollection",
      features: places.map((p, i) => ({
        type: "Feature",
        id: i,
        properties: { name: p.name, href: p.href, weight: p.weight },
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
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["get", "weight"],
            1,
            3.5,
            8,
            8,
          ],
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
        filter: [">=", ["get", "weight"], 2],
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Noto Sans Regular"],
          "text-size": [
            "interpolate",
            ["linear"],
            ["get", "weight"],
            1,
            11,
            8,
            14,
          ],
          "symbol-sort-key": ["-", 0, ["get", "weight"]],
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
        cooperativeGestures: true,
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
    // made once per era
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [era, near]);

  return (
    <div className={cn(PANEL_RAISED, "overflow-hidden")}>
      <div className="relative aspect-[4/3] bg-map-land sm:aspect-[16/9]">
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
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 border-t border-rule px-4 py-2.5 font-sans text-sm">
        <span className="text-ink-muted">
          {note ??
            `${places.length} places this era’s stories name; the larger, the more often.`}
        </span>
        <Link
          href={href ?? `/atlas?era=${era}`}
          className="inline-flex items-center gap-1 font-medium text-ink link-underline"
        >
          <MapPin aria-hidden className="size-3.5" />
          Open in the Atlas
        </Link>
      </div>
    </div>
  );
}
