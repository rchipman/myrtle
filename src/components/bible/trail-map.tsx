"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as MlMap } from "maplibre-gl";
import Link from "@/components/myrtle/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { bordersUrl } from "@/lib/borders";
import type { EraId } from "@/lib/story";
import { useNearView } from "@/lib/use-near-view";
import { mapStyle, NO_ROUTE, themeColors } from "@/components/atlas/map-style";
import { Portrait } from "@/components/myrtle/portrait";
import { PANEL_FLOATING, PANEL_RAISED } from "@/lib/ui";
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
export function TrailMap({
  stops,
  era,
  year,
  atlasHref,
}: {
  stops: TrailStop[];
  /** The era whose powers are drawn under the route, as on the era map. */
  era: EraId;
  /** The year its borders are drawn for, for the corner label. */
  year?: number;
  atlasHref: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const near = useNearView(box);
  const map = useRef<MlMap | null>(null);
  const shown = useRef(0);
  const [step, setStep] = useState(0);
  // counts each time the layers are added (again after a theme change)
  const [ready, setReady] = useState(0);
  const [failed, setFailed] = useState(false);
  // full screen fills the window with the map, the steps and the words
  // (Rob, 2026-12-13); arrow keys step, Esc closes
  const [full, setFull] = useState(false);
  // the dot under the pointer, for its hover card (Rob, 2026-12-13)
  const [hover, setHover] = useState<{
    key: string;
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);
  // where the medallion stands once the line has reached this step
  const [landed, setLanded] = useState<{
    step: number;
    x: number;
    y: number;
  } | null>(null);
  const placed = stops.filter((s) => s.at);
  const fullNow = useRef(false);
  const stepRef = useRef(0);
  useEffect(() => {
    stepRef.current = step;
  }, [step]);
  /**
   * Frame this step's move: the leg from the last place to this one, or the
   * whole route at the start (Rob, 2026-12-13). Room is left on the right
   * for the landing name.
   */
  const frame = (m: MlMap, i: number, ms: number) => {
    const prev = stops
      .slice(0, i)
      .reverse()
      .find((s) => s.at)?.at;
    const cur = stops[i]?.at;
    const pts =
      i === 0 || !prev || !cur ? placed.map((s) => s.at!) : [prev, cur];
    if (!pts.length) return;
    const lons = pts.map((p) => p.lon);
    const lats = pts.map((p) => p.lat);
    const big = fullNow.current;
    m.fitBounds(
      [
        [Math.min(...lons), Math.min(...lats)],
        [Math.max(...lons), Math.max(...lats)],
      ],
      {
        padding:
          i === 0
            ? big
              ? 80
              : 40
            : big
              ? { top: 110, bottom: 110, left: 110, right: 200 }
              : { top: 60, bottom: 60, left: 60, right: 130 },
        maxZoom: i === 0 ? 7 : 6.5,
        duration: ms,
        essential: false,
      },
    );
  };
  /** Put the medallion on this step's place, in screen terms. */
  const land = (m: MlMap, i: number) => {
    const at = stops[i]?.at;
    if (!at) return setLanded(null);
    const p = m.project([at.lon, at.lat]);
    setLanded({ step: i, x: p.x, y: p.y });
  };

  // The map, made once.
  useEffect(() => {
    if (!near) return;
    let alive = true;
    let m: MlMap | undefined;
    let theme: MutationObserver | undefined;
    let realms: GeoJSON.FeatureCollection = NO_ROUTE;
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
        style: mapStyle(NO_ROUTE, realms),
        bounds,
        fitBoundsOptions: { padding: 40, maxZoom: 7 },
        attributionControl: false,
        // still: no pan or zoom, but the dots answer the pointer
        dragPan: false,
        scrollZoom: false,
        boxZoom: false,
        doubleClickZoom: false,
        keyboard: false,
        touchZoomRotate: false,
        dragRotate: false,
        touchPitch: false,
        renderWorldCopies: false,
      });
      m.addControl(
        new ml.AttributionControl({ compact: true }),
        "bottom-right",
      );
      m.on("style.load", addLayers);
      // the medallion rides the map as the camera moves
      m.on("move", () =>
        setLanded((l) => {
          const at = l && stops[l.step]?.at;
          if (!l || !at || !m) return l;
          const p = m.project([at.lon, at.lat]);
          return { ...l, x: p.x, y: p.y };
        }),
      );
      m.on("mousemove", "trail-dots", (e) => {
        const key = e.features?.[0]?.properties?.key;
        m!.getCanvas().style.cursor = "pointer";
        const c = m!.getContainer();
        if (key)
          setHover({
            key,
            x: e.point.x,
            y: e.point.y,
            w: c.clientWidth,
            h: c.clientHeight,
          });
      });
      m.on("mouseleave", "trail-dots", () => {
        m!.getCanvas().style.cursor = "";
        setHover(null);
      });
      // a dot steps to that place's next stop, after the one shown
      m.on("click", "trail-dots", (e) => {
        const key = e.features?.[0]?.properties?.key;
        if (!key) return;
        const at = stops.flatMap((s, i) => (s.key === key ? [i] : []));
        if (at.length) setStep((cur) => at.find((i) => i > cur) ?? at[0]);
      });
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
        m?.setStyle(mapStyle(NO_ROUTE, realms));
      });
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
            shown.current = -1;
            m?.setStyle(mapStyle(NO_ROUTE, fc));
          })
          .catch(() => {});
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

  // The landed place wears its own name, so the map's small one steps aside.
  useEffect(() => {
    const m = map.current;
    if (!ready || !m?.getLayer("trail-names")) return;
    const key = landed ? stops[landed.step]?.key : undefined;
    m.setFilter("trail-names", key ? ["!=", ["get", "key"], key] : null);
  }, [landed, ready, stops]);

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
    let raf = 0;
    const still =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    frame(m, step, still ? 0 : DRAW_MS);
    if (!forward || still) {
      set(pts);
      raf = requestAnimationFrame(() => land(m, step));
      return () => cancelAnimationFrame(raf);
    }
    const a = pts[pts.length - 2];
    const b = pts[pts.length - 1];
    // the medallion leaves as the line sets out, and lands when it arrives
    raf = requestAnimationFrame(() => setLanded(null));
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / DRAW_MS);
      const e = 1 - (1 - k) ** 3;
      set([
        ...pts.slice(0, -1),
        [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e],
      ]);
      if (k < 1) raf = requestAnimationFrame(tick);
      else land(m, step);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      set(pts);
    };
    // land is remade each render; it reads only stops, a dependency here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, ready, stops]);

  const s = stops[step];
  const last = stops.length - 1;
  const clamp = (i: number) => Math.max(0, Math.min(last, i));
  const go = (i: number) => setStep(clamp(i));
  useEffect(() => {
    const m = map.current;
    // resize to the new box, then frame the step in it again
    fullNow.current = full;
    const raf = requestAnimationFrame(() => {
      if (!m) return;
      m.resize();
      frame(m, stepRef.current, 0);
    });
    if (!full) return () => cancelAnimationFrame(raf);
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    root.dataset.trailFull = "";
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFull(false);
      else if (e.key === "ArrowRight") setStep((k) => Math.min(last, k + 1));
      else if (e.key === "ArrowLeft") setStep((k) => Math.max(0, k - 1));
    };
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(raf);
      root.style.overflow = before;
      delete root.dataset.trailFull;
      window.removeEventListener("keydown", key);
    };
    // frame is remade each render; it reads only stops and refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full, last, stops]);
  const by = (d: number) => setStep((k) => clamp(k + d));

  // The index: each arrow sits in the gap before its place, and the list is
  // pulled left and clipped so no line starts with one.
  const chips = (
    <div className="overflow-hidden py-1">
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
  );

  return (
    <div className="mt-(--space-4)">
      <div
        role={full ? "dialog" : undefined}
        aria-modal={full || undefined}
        aria-label={full ? "Where the story moves" : undefined}
        className={cn(
          full
            ? "fixed inset-0 z-[70] flex flex-col bg-surface-raised sm:flex-row"
            : cn(PANEL_RAISED, "overflow-hidden"),
        )}
      >
        <div
          className={cn(
            "relative bg-map-land",
            full ? "min-h-0 flex-1" : "aspect-[4/3] sm:aspect-[16/9]",
          )}
        >
          <button
            type="button"
            onClick={() => setFull((f) => !f)}
            aria-label={full ? "Leave full screen" : "Full screen"}
            className="absolute top-2 right-2 z-10 grid size-9 place-items-center rounded-full bg-surface-raised/90 text-ink shadow-raised hover:bg-surface-raised"
          >
            {full ? (
              <Minimize2 aria-hidden className="size-4" />
            ) : (
              <Maximize2 aria-hidden className="size-4" />
            )}
          </button>
          <div className="absolute inset-0">
            <div ref={box} className="size-full" />
          </div>
          {/* when the line reaches a stop, its dot opens into the medallion
              and name, as a chosen pin does on the Atlas (Rob, 2026-12-13) */}
          {landed?.step === step && (
            <span
              key={step}
              aria-hidden
              className="pointer-events-none absolute z-[5] flex items-center gap-1.5"
              style={{
                left: landed.x,
                top: landed.y,
                transform: `translate(${s.portrait ? -28 : -6}px, -50%)`,
              }}
            >
              {s.portrait ? (
                <span className="trail-medal rounded-full shadow-raised">
                  <Portrait
                    id={s.portrait}
                    alt=""
                    size={56}
                    variant="medallion"
                  />
                </span>
              ) : (
                <span className="block size-3 rounded-full border-2 border-surface-raised bg-ink" />
              )}
              <span className="trail-medal rounded-sm bg-surface-raised px-2 py-0.5 font-display text-base whitespace-nowrap text-ink shadow-raised">
                {s.name}
              </span>
            </span>
          )}
          {hover && <DotCard stops={stops} hover={hover} />}
          {year !== undefined && (
            <p className="absolute top-2 left-2 z-10 rounded-full bg-surface-raised/90 px-2.5 py-0.5 type-ui-caption text-ink-muted shadow-raised">
              The powers about {year < 0 ? `${-year} BC` : `AD ${year}`}
            </p>
          )}
          {failed && (
            <p className="absolute inset-x-3 bottom-3 z-10 rounded-md bg-surface-raised/95 px-3 py-2 type-ui-caption text-ink-muted shadow-raised">
              The map could not load.
            </p>
          )}
        </div>
        {/* in full screen the steps sit in a side panel, so the map keeps
            its height and every place stays in view (Rob, 2026-12-13) */}
        <div
          className={cn(
            full &&
              "flex max-h-[45%] flex-col overflow-y-auto *:shrink-0 border-t border-rule sm:max-h-none sm:w-96 sm:shrink-0 sm:border-t-0 sm:border-l",
          )}
        >
          <div
            className={cn(
              "flex items-center justify-between gap-3 px-4 py-2.5 font-sans text-sm",
              !full && "border-t border-rule",
            )}
          >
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
                <Portrait
                  id={s.portrait}
                  size={48}
                  variant="medallion"
                  alt=""
                />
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
                  <p className="mt-1 font-read text-read--1 text-ink">
                    {s.note}
                  </p>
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
          {full && (
            <div className="border-t border-rule px-4 py-3">{chips}</div>
          )}
          <div
            className={cn(
              "flex justify-end border-t border-rule px-4 py-2.5 font-sans text-sm",
              full && "mt-auto",
            )}
          >
            <Link
              href={atlasHref}
              className="inline-flex items-center gap-1 font-medium text-ink link-underline"
            >
              <MapPin aria-hidden className="size-3.5" />
              Open in the Atlas
            </Link>
          </div>
        </div>
      </div>

      {!full && <div className="mt-(--space-4)">{chips}</div>}
    </div>
  );
}

/**
 * The hover card for a dot, built as the Atlas pin's card is (atlas-map.tsx):
 * the bust, the name, then each stop the story makes there with its line.
 * It flips above or leftward near the map's edges, as the Atlas card does.
 */
function DotCard({
  stops,
  hover,
}: {
  stops: TrailStop[];
  hover: { key: string; x: number; y: number; w: number; h: number };
}) {
  const here = stops.flatMap((s, i) =>
    s.key === hover.key ? [{ ...s, i }] : [],
  );
  const first = here[0];
  if (!first) return null;
  const below = hover.y < hover.h / 2;
  const left = hover.x > hover.w / 2;
  return (
    <div
      aria-hidden
      className={cn(
        PANEL_FLOATING,
        "pointer-events-none absolute z-20 w-72 p-3 text-left",
      )}
      style={{
        top: below ? hover.y + 14 : undefined,
        bottom: below ? undefined : hover.h - hover.y + 14,
        left: left ? undefined : Math.max(8, hover.x - 16),
        right: left ? Math.max(8, hover.w - hover.x - 16) : undefined,
      }}
    >
      <div className="flex items-center gap-2.5">
        <Portrait id={first.portrait ?? ""} alt="" size={44} variant="bust" />
        <div className="min-w-0">
          <p className="type-ui-label-s text-ink-muted">
            {here.length === 1 ? "Stop" : "Stops"}{" "}
            {here.map((h) => h.i + 1).join(", ")} of {stops.length}
          </p>
          <p className="font-reading text-lg leading-tight text-ink">
            {first.name}
          </p>
        </div>
      </div>
      <ul className="mt-2 space-y-1">
        {here.map((h) => (
          <li key={h.i} className="type-ui-caption text-ink">
            <span className="text-ink-muted">
              {h.from === h.to ? "Chapter" : "Chapters"} {span(h.from, h.to)}
              {h.note ? ": " : ""}
            </span>
            {h.note}
          </li>
        ))}
      </ul>
      <p className="mt-2 type-ui-caption text-ink-muted">
        Click the dot to step there.
      </p>
    </div>
  );
}
