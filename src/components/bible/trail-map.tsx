"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as MlMap } from "maplibre-gl";
import Link from "@/components/myrtle/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useNearView } from "@/lib/use-near-view";
import { mapStyle, NO_ROUTE, themeColors } from "@/components/atlas/map-style";
import { Portrait } from "@/components/myrtle/portrait";
import { PANEL_RAISED } from "@/lib/ui";
import { cn } from "@/lib/cn";

export type TrailStop = {
  from: number;
  to: number;
  key: string;
  name: string;
  portrait?: string;
  at?: { lat: number; lon: number };
  note?: string;
  why?: string;
  href: string;
};

const span = (a: number, b: number) => (a === b ? `${a}` : `${a}–${b}`);
const DRAW_MS = 650;

/**
 * Where the story moves, as a walk (Rob, 2026-12-13): a still map of the
 * book's region with every stop as a dot, a card for one stop, and Back and
 * Next that draw the line on to the next stop or take the last leg away.
 * The chips below are the index: tap one to jump there. The map stays
 * fitted to the whole route; it loads only when the reader comes near.
 */
export function TrailMap({ stops }: { stops: TrailStop[] }) {
  const box = useRef<HTMLDivElement>(null);
  const near = useNearView(box);
  const map = useRef<MlMap | null>(null);
  const shown = useRef(0);
  const [step, setStep] = useState(0);
  // counts each time the layers are added (again after a theme change)
  const [ready, setReady] = useState(0);
  const [failed, setFailed] = useState(false);
  const placed = stops.filter((s) => s.at);

  // The map, made once.
  useEffect(() => {
    if (!near) return;
    let alive = true;
    let m: MlMap | undefined;
    let theme: MutationObserver | undefined;
    const addLayers = () => {
      if (!m || m.getSource("trail-dots")) return;
      const c = themeColors();
      const seen = new Set<string>();
      m.addSource("trail-dots", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: placed.flatMap((s) => {
            if (seen.has(s.key)) return [];
            seen.add(s.key);
            return [
              {
                type: "Feature",
                properties: { key: s.key, name: s.name },
                geometry: {
                  type: "Point",
                  coordinates: [s.at!.lon, s.at!.lat],
                },
              },
            ];
          }),
        },
      });
      m.addSource("trail-line", { type: "geojson", data: NO_ROUTE });
      m.addSource("trail-here", { type: "geojson", data: NO_ROUTE });
      m.addSource("trail-leg", { type: "geojson", data: NO_ROUTE });
      m.addLayer({
        id: "trail-line",
        type: "line",
        source: "trail-line",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": c.ink,
          "line-width": 2,
          "line-opacity": 0.3,
          "line-dasharray": [2, 1.5],
        },
      });
      m.addLayer({
        id: "trail-leg",
        type: "line",
        source: "trail-leg",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": c.ink, "line-width": 2.5, "line-opacity": 0.9 },
      });
      m.addLayer({
        id: "trail-dots",
        type: "circle",
        source: "trail-dots",
        paint: {
          "circle-radius": 4,
          "circle-color": c.ink,
          "circle-opacity": 0.55,
          "circle-stroke-color": c.land,
          "circle-stroke-width": 1.5,
        },
      });
      m.addLayer({
        id: "trail-names",
        type: "symbol",
        source: "trail-dots",
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Noto Sans Regular"],
          "text-size": 11,
          "text-offset": [0, 0.7],
          "text-anchor": "top",
          "text-padding": 2,
        },
        paint: {
          "text-color": c.ink,
          "text-halo-color": c.land,
          "text-halo-width": 1.5,
        },
      });
      m.addLayer({
        id: "trail-here",
        type: "circle",
        source: "trail-here",
        paint: {
          "circle-radius": 8,
          "circle-color": c.ink,
          "circle-stroke-color": c.land,
          "circle-stroke-width": 2.5,
        },
      });
      setReady((r) => r + 1);
    };
    (async () => {
      const ml = await import("maplibre-gl");
      if (!alive || !box.current) return;
      const bounds = new ml.LngLatBounds();
      for (const s of placed) bounds.extend([s.at!.lon, s.at!.lat]);
      m = new ml.Map({
        container: box.current,
        style: mapStyle(NO_ROUTE, NO_ROUTE),
        bounds,
        fitBoundsOptions: { padding: 40, maxZoom: 7 },
        attributionControl: false,
        interactive: false,
        renderWorldCopies: false,
      });
      m.addControl(
        new ml.AttributionControl({ compact: true }),
        "bottom-right",
      );
      m.on("style.load", addLayers);
      m.on("error", (e) => {
        if (!m?.loaded() && /style|tiles/i.test(String(e.error?.message)))
          setFailed(true);
      });
      m.once("load", () =>
        box.current
          ?.querySelector(".maplibregl-compact-show")
          ?.classList.remove("maplibregl-compact-show"),
      );
      map.current = m;
      theme = new MutationObserver(() => {
        shown.current = -1;
        m?.setStyle(mapStyle(NO_ROUTE, NO_ROUTE));
      });
      theme.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "data-contrast"],
      });
    })().catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      theme?.disconnect();
      m?.remove();
      map.current = null;
    };
    // made once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [near]);

  // The line up to this step; a step forward draws its last leg.
  useEffect(() => {
    const m = map.current;
    if (!ready || !m?.getSource("trail-line")) return;
    const pts = stops
      .slice(0, step + 1)
      .flatMap((s) => (s.at ? [[s.at.lon, s.at.lat] as [number, number]] : []));
    const line = m.getSource("trail-line") as GeoJSONSource;
    const here = m.getSource("trail-here") as GeoJSONSource;
    const cur = stops[step].at;
    here.setData(
      cur
        ? {
            type: "Feature",
            properties: {},
            geometry: { type: "Point", coordinates: [cur.lon, cur.lat] },
          }
        : NO_ROUTE,
    );
    // the road so far faint, the newest leg solid, so the latest move
    // reads even where the story goes back and forth
    const leg = m.getSource("trail-leg") as GeoJSONSource;
    const lineOf = (c: [number, number][]): GeoJSON.GeoJSON =>
      c.length > 1
        ? {
            type: "Feature",
            properties: {},
            geometry: { type: "LineString", coordinates: c },
          }
        : NO_ROUTE;
    const set = (coords: [number, number][]) => {
      line.setData(lineOf(coords.slice(0, -1)));
      leg.setData(lineOf(coords.slice(-2)));
    };
    const forward = step === shown.current + 1 && pts.length > 1;
    shown.current = step;
    const still =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!forward || still) {
      set(pts);
      return;
    }
    const a = pts[pts.length - 2];
    const b = pts[pts.length - 1];
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / DRAW_MS);
      const e = 1 - (1 - k) ** 3;
      set([
        ...pts.slice(0, -1),
        [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e],
      ]);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      set(pts);
    };
  }, [step, ready, stops]);

  const s = stops[step];
  const last = stops.length - 1;
  const clamp = (i: number) => Math.max(0, Math.min(last, i));
  const go = (i: number) => setStep(clamp(i));
  const by = (d: number) => setStep((k) => clamp(k + d));

  return (
    <div className="mt-(--space-4)">
      <div className={cn(PANEL_RAISED, "overflow-hidden")}>
        <div className="relative aspect-[4/3] bg-map-land sm:aspect-[16/9]">
          <div className="absolute inset-0">
            <div ref={box} className="size-full" />
          </div>
          {failed && (
            <p className="absolute inset-x-3 bottom-3 z-10 rounded-md bg-surface-raised/95 px-3 py-2 type-ui-caption text-ink-muted shadow-raised">
              The map could not load.
            </p>
          )}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-rule px-4 py-2.5 font-sans text-sm">
          <button
            type="button"
            onClick={() => by(-1)}
            disabled={step === 0}
            className="inline-flex items-center gap-1 rounded-full border border-rule px-3 py-1 text-ink hover:border-ink-muted disabled:opacity-40"
          >
            <ArrowLeft aria-hidden className="size-3.5" />
            Back
          </button>
          <span className="text-ink-muted tabular-nums">
            {step + 1} of {stops.length}
          </span>
          <button
            type="button"
            onClick={() => by(1)}
            disabled={step === last}
            className="inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1 font-medium text-page hover:opacity-90 disabled:opacity-40"
          >
            Next
            <ArrowRight aria-hidden className="size-3.5" />
          </button>
        </div>
        {/* the controls sit right under the map and never move; the
            words below may grow (Rob, 2026-12-13) */}
        <div className="min-h-32 border-t border-rule px-4 py-3">
          <div className="flex items-start gap-3">
            {s.portrait ? (
              <Portrait id={s.portrait} size={48} variant="medallion" alt="" />
            ) : (
              <span className="size-12 shrink-0" />
            )}
            <div className="min-w-0 flex-1" aria-live="polite">
              <p className="font-read text-read-0 text-ink">
                {s.name}{" "}
                <span className="font-sans text-xs text-ink-muted tabular-nums">
                  {s.from === s.to ? "chapter" : "chapters"}{" "}
                  {span(s.from, s.to)}
                </span>
              </p>
              {s.why && (
                <p className="mt-0.5 font-sans text-sm text-ink-muted">
                  <span className="font-medium text-ink">Why here:</span>{" "}
                  {s.why}
                </p>
              )}
              {s.note && (
                <p className="mt-1 font-read text-read--1 text-ink">{s.note}</p>
              )}
              <Link
                href={s.href}
                className="mt-1 inline-flex items-center gap-1 font-sans text-sm font-medium text-ink link-underline"
              >
                Read chapter {s.from}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* The index: each arrow sits in the gap before its place, and the
          list is pulled left and clipped so no line starts with one. */}
      <div className="mt-(--space-4) overflow-hidden py-1">
        <ol className="-ml-7 flex flex-wrap items-center gap-y-2">
          {stops.map((t, i) => (
            <li
              key={`${t.key}-${t.from}`}
              className="relative inline-flex items-center pl-7"
            >
              <span
                aria-hidden
                className="absolute inset-y-0 left-0 grid w-7 place-items-center text-ink-muted"
              >
                →
              </span>
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === step ? "step" : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border bg-surface-raised py-0.5 pr-2.5 pl-0.5 font-read text-read--1 text-ink hover:border-ink-muted",
                  i === step ? "border-ink" : "border-rule",
                  i > step && "opacity-60",
                )}
              >
                {t.portrait ? (
                  <Portrait
                    id={t.portrait}
                    size={26}
                    variant="medallion"
                    alt=""
                  />
                ) : (
                  <span className="w-1" />
                )}
                {t.name}{" "}
                <span className="font-sans text-xs text-ink-muted tabular-nums">
                  {span(t.from, t.to)}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
