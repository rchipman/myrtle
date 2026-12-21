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
import Image from "@/components/myrtle/media-image";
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
 * Next, each naming the stop it goes to, that draw the line on or take the
 * last leg away. Full screen lists every stop as a medallion chain beside
 * the map. It loads only when the reader comes near.
 */
export function TrailMap({
  stops,
  era,
  year,
  atlasHref,
  still,
}: {
  stops: TrailStop[];
  /** The era whose powers are drawn under the route, as on the era map. */
  era: EraId;
  /** The year its borders are drawn for, for the corner label. */
  year?: number;
  atlasHref: string;
  /** The still of the route, without "-parchment.webp" / "-ink.webp". */
  still?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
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
  // html[data-trail-still], set by scripts/trail-stills.ts, draws the bare
  // map at the start: no marker, medallion or panel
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
    if (!full) return;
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
      shown.current = 0;
      setReady(0);
      setLanded(null);
      setHover(null);
    };
    // made each time full screen opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full]);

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
    const bare = "trailStill" in document.documentElement.dataset;
    const cur = stops[step].at;
    here.setData(
      cur && !bare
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
    if (bare) {
      // the still: the whole road, faint, with nothing chosen
      const all = placed.map((t) => [t.at!.lon, t.at!.lat] as [number, number]);
      line.setData(lineOf(all));
      leg.setData(NO_ROUTE);
      frame(m, 0, 0);
      return;
    }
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

  // Back and Next only: the chain above names every stop (Rob, 2026-12-13)
  const controls = (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5 font-sans text-sm">
      <button
        type="button"
        onClick={() => by(-1)}
        disabled={step === 0}
        className="inline-flex items-center gap-1 rounded-full border border-rule-strong px-3 py-1.5 text-ink hover:border-ink disabled:opacity-40"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Back
      </button>
      <span className="text-ink-muted tabular-nums">
        {step + 1} of {stops.length}
      </span>
      <button
        type="button"
        onClick={() => by(1)}
        disabled={step === last}
        className="inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 font-medium text-page hover:opacity-90 disabled:opacity-40"
      >
        Next
        <ArrowRight aria-hidden className="size-4" />
      </button>
    </div>
  );
  const readIt = (t: TrailStop) => (
    <Link
      href={t.href}
      className="mt-1 inline-flex items-center gap-1 font-sans text-sm font-medium text-ink link-underline"
    >
      Read chapter {t.from}
    </Link>
  );

  const link = (
    <div
      className={cn(
        "flex justify-end border-rule px-4 py-2.5 font-sans text-sm",
        full ? "border-b" : "border-t",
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
  );

  // In full screen the stops are a medallion chain, as the stories under
  // "How it unfolds" are; each step moves along it (Rob, 2026-12-13).
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (!full) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.current?.querySelector(`[data-step="${step}"]`)?.scrollIntoView({
      block: "center",
      behavior: still ? "auto" : "smooth",
    });
  }, [step, full]);
  const chain = (
    <ol ref={list} className="space-y-(--space-4) px-4 py-4">
      {stops.map((t, i) => {
        const on = i === step;
        return (
          <li
            key={`${t.key}-${t.from}`}
            data-step={i}
            className="relative not-last:before:absolute not-last:before:top-12 not-last:before:-bottom-(--space-4) not-last:before:left-[23px] not-last:before:w-0.5 not-last:before:bg-gilt/40"
          >
            <button
              type="button"
              onClick={() => go(i)}
              aria-current={on ? "step" : undefined}
              className={cn(
                "group flex w-full gap-3 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
              )}
            >
              <span
                className={cn(
                  "relative grid size-12 shrink-0 place-items-center rounded-full border-2 bg-surface-raised font-read text-ink-muted tabular-nums",
                  on ? "border-gilt shadow-raised" : "border-gilt/50",
                )}
              >
                <span
                  className={cn(
                    "grid place-items-center",
                    !on && "opacity-60 group-hover:opacity-100",
                  )}
                >
                  {t.portrait ? (
                    <Portrait
                      id={t.portrait}
                      size={40}
                      variant="medallion"
                      alt=""
                    />
                  ) : (
                    i + 1
                  )}
                </span>
              </span>
              <span
                className={cn(
                  "min-w-0 pt-0.5",
                  !on && "opacity-60 group-hover:opacity-100",
                )}
              >
                <span className="block type-ui-caption text-ink-muted tabular-nums">
                  {t.from === t.to ? "Chapter" : "Chapters"}{" "}
                  {span(t.from, t.to)}
                </span>
                <span className="block font-read text-read-0 leading-read-tight font-medium text-ink">
                  {t.name}
                </span>
                {on && t.why && (
                  <span className="mt-0.5 block font-sans text-sm text-ink-muted">
                    <span className="font-medium text-ink">Why here:</span>{" "}
                    {t.why}
                  </span>
                )}
                {t.note && (
                  <span
                    className={cn(
                      "mt-1 block font-read text-read--1 leading-snug",
                      on ? "text-ink" : "line-clamp-2 text-ink-muted",
                    )}
                  >
                    {t.note}
                  </span>
                )}
              </span>
            </button>
            {on && <div className="pl-15">{readIt(t)}</div>}
          </li>
        );
      })}
    </ol>
  );

  const open = () => setFull(true);
  if (!full)
    return (
      <div className="mt-(--space-4)">
        {/* The page shows a still of the route, made from our own map ahead
            of time (scripts/trail-stills.ts); the live map loads only in
            full screen, to keep the page light (Rob, 2026-12-13). */}
        <div className={cn(PANEL_RAISED, "overflow-hidden")}>
          <button
            type="button"
            onClick={open}
            aria-label={`Walk the trail, ${stops.length} stops, on the map`}
            className="group relative block aspect-[16/9] w-full bg-map-land focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {still && (
              <>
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
              </>
            )}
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
              Walk the trail · {stops.length} stops
              <ArrowRight className="size-4" />
            </span>
          </button>
          {link}
        </div>
      </div>
    );

  return (
    <div
      role="dialog"
      aria-modal
      aria-label="Where the story moves"
      className="fixed inset-0 z-[70] flex flex-col bg-surface-raised sm:flex-row"
    >
      <div className="relative min-h-0 flex-1 bg-map-land">
        <button
          type="button"
          data-trail-ui
          onClick={() => setFull(false)}
          aria-label="Leave full screen"
          className="absolute top-2 right-2 z-10 grid size-9 place-items-center rounded-full bg-surface-raised/90 text-ink shadow-raised hover:bg-surface-raised"
        >
          <Minimize2 aria-hidden className="size-4" />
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
            data-trail-ui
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
          <p
            data-trail-ui
            className="absolute top-2 left-2 z-10 rounded-full bg-surface-raised/90 px-2.5 py-0.5 type-ui-caption text-ink-muted shadow-raised"
          >
            The powers about {year < 0 ? `${-year} BC` : `AD ${year}`}
          </p>
        )}
        {failed && (
          <p className="absolute inset-x-3 bottom-3 z-10 rounded-md bg-surface-raised/95 px-3 py-2 type-ui-caption text-ink-muted shadow-raised">
            The map could not load.
          </p>
        )}
      </div>
      {/* the steps sit in a side panel, so the map keeps its height and
          every place stays in view; Back and Next stay at its foot while
          the chain keeps the current stop in its middle (Rob, 2026-12-13) */}
      <div
        data-trail-ui
        className="flex max-h-[45%] min-h-0 flex-col border-t border-rule sm:max-h-none sm:w-96 sm:shrink-0 sm:border-t-0 sm:border-l"
      >
        {link}
        <div
          aria-live="polite"
          className="min-h-0 flex-1 overflow-y-auto py-[30vh] sm:py-[40vh]"
        >
          {chain}
        </div>
        <div className="border-t border-rule">{controls}</div>
      </div>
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
