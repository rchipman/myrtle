"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MlMap } from "maplibre-gl";
import Link from "@/components/myrtle/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useNearView } from "@/lib/use-near-view";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import {
  addPatterns,
  mapStyle,
  withoutRelief,
  POWER_TINTS,
  themeIsDark,
  NO_ROUTE,
  themeColors,
} from "@/components/atlas/map-style";
import {
  BORDER_YEARS,
  type BorderFeature,
  bordersUrl,
  rulersAt,
} from "@/lib/borders";
import { cn } from "@/lib/cn";
import { EraArt } from "@/components/atlas/atlas-timeline";
import type { EraId } from "@/lib/story";
import { ChipHoverCard } from "./chip-hover-card";
import { PANEL_RAISED } from "@/lib/ui";

export type SheetAtlasPlace = {
  name: string;
  lat: number;
  lon: number;
  /** Its sheet, for the places around it. */
  href?: string;
  /** Its pin's size, 1 to 3, as on the Atlas (pinSize). */
  size?: 1 | 2 | 3;
};

export type SheetAtlasEra = { era: EraId; label: string; text: string };

/** The room a fitted frame leaves round its places, in map pixels. */
const FIT_EDGE = 48;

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

const aboutYear = (y: number) => (y < 0 ? `about ${-y} BC` : `about AD ${y}`);

const points = (
  here: SheetAtlasPlace,
  near: SheetAtlasPlace[],
): GeoJSON.FeatureCollection => ({
  type: "FeatureCollection",
  features: [
    ...near.map((p, i) => ({
      type: "Feature" as const,
      id: i + 1,
      properties: {
        name: p.name,
        href: p.href ?? "",
        here: false,
        size: p.size ?? 1,
      },
      geometry: { type: "Point" as const, coordinates: [p.lon, p.lat] },
    })),
    {
      type: "Feature" as const,
      id: 0,
      properties: { name: here.name, href: "", here: true, size: 3 },
      geometry: { type: "Point" as const, coordinates: [here.lon, here.lat] },
    },
  ],
});

/**
 * A place's sheet: the Atlas's own live map beside the place's story through
 * the eras (Rob, 2026-12-08: "on the one sheet we can put the full atlas").
 * Choosing an era draws its powers, as on the Atlas; the places around it
 * are marked and open their own sheets. Page scroll is left alone: the map
 * zooms with its buttons, a pinch, or Ctrl/⌘ and the wheel.
 */
export function SheetAtlas({
  here,
  near,
  eras,
  powers,
  atlasHref,
  today,
  fit = false,
  tall = false,
  eraColumn = true,
}: {
  here: SheetAtlasPlace;
  near: SheetAtlasPlace[];
  eras: SheetAtlasEra[];
  /** Each power with a sheet or a card, by its name on the borders. */
  powers: Record<string, { href: string; when: string }>;
  atlasHref?: string;
  /** Satellite and Street View, when the spot is sure enough. */
  today: { label: string; href: string }[];
  /**
   * Open framing the place and all its neighbours (an event among the sites
   * of its time), not close on the place alone.
   */
  fit?: boolean;
  /** Square on a phone, so a wide frame's names aren't cut off. */
  tall?: boolean;
  /**
   * The Through the story column. Off where one era would leave it mostly
   * empty (an event sheet): its borders are still drawn.
   */
  eraColumn?: boolean;
}) {
  const column = eraColumn && eras.length > 0;
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const drawn = useRef<GeoJSON.FeatureCollection>(NO_ROUTE);
  const [era, setEra] = useState<EraId | null>(
    eras.find((x) => BORDER_YEARS[x.era] !== undefined)?.era ?? null,
  );
  const [failed, setFailed] = useState(false);
  /** Who held the place in the era shown. */
  const [rulers, setRulers] = useState<string[]>([]);
  const uid = useId();
  // a power's sheet or card; until it has one, the Atlas at this era
  const powerHref = (name: string) => powers[name]?.href ?? `/atlas?era=${era}`;
  // the powers drawn in view, for the legend (Rob, 2026-12-08: "a legend in
  // the bottom left with the powers colors"; shown even for one, as it reads
  // more clearly than naming them in the corner)
  const [legend, setLegend] = useState<
    { name: string; tone: number; wiki?: string; dark: boolean }[]
  >([]);
  const year = era ? BORDER_YEARS[era] : undefined;

  // the map, made once it nears the screen
  const inView = useNearView(box);
  useEffect(() => {
    if (!inView) return;
    let alive = true;
    let m: MlMap | undefined;
    let theme: MutationObserver | undefined;
    const data = points(here, near);
    const addPlaces = () => {
      if (!m || m.getSource("sheet-places")) return;
      const c = themeColors();
      m.addSource("sheet-places", { type: "geojson", data });
      m.addLayer({
        id: "sheet-places",
        type: "circle",
        source: "sheet-places",
        paint: {
          // the place itself; its neighbours in the Atlas's three sizes
          "circle-radius": [
            "case",
            ["get", "here"],
            7,
            ["match", ["get", "size"], 3, 5.5, 2, 4.5, 3.5],
          ],
          "circle-color": c.ink,
          "circle-stroke-color": c.land,
          "circle-stroke-width": ["case", ["get", "here"], 2.5, 1.5],
          "circle-opacity": ["case", ["get", "here"], 1, 0.7],
        },
      });
      // its neighbours named where they fit; the place itself always
      for (const here of [false, true])
        m.addLayer({
          id: here ? "sheet-here-name" : "sheet-place-names",
          type: "symbol",
          source: "sheet-places",
          filter: ["==", ["get", "here"], here],
          layout: {
            "text-field": ["get", "name"],
            "text-font": [here ? "Noto Sans Bold" : "Noto Sans Regular"],
            "text-size": here ? 14 : 11,
            "text-offset": [0, here ? 0.9 : 0.7],
            "text-anchor": "top",
            "text-padding": 3,
            ...(!here && {
              "symbol-sort-key": ["-", 0, ["get", "size"]],
            }),
            "text-allow-overlap": here,
            "text-ignore-placement": here,
          },
          paint: {
            "text-color": c.ink,
            "text-halo-color": c.land,
            "text-halo-width": 1.5,
            "text-opacity": here ? 1 : 0.8,
          },
        });
    };
    (async () => {
      const ml = await import("maplibre-gl");
      if (!alive || !box.current) return;
      m = new ml.Map({
        container: box.current,
        style: withoutRelief(mapStyle(NO_ROUTE, drawn.current)),
        ...(fit && near.length > 0
          ? {
              bounds: [
                [
                  Math.min(here.lon, ...near.map((p) => p.lon)),
                  Math.min(here.lat, ...near.map((p) => p.lat)),
                ],
                [
                  Math.max(here.lon, ...near.map((p) => p.lon)),
                  Math.max(here.lat, ...near.map((p) => p.lat)),
                ],
              ] as [[number, number], [number, number]],
              fitBoundsOptions: { padding: FIT_EDGE, maxZoom: 7 },
            }
          : { center: [here.lon, here.lat] as [number, number], zoom: 8 }),
        minZoom: 3,
        maxZoom: 13,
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
        if (!m?.getLayer("empires")) return setLegend([]);
        const dark = themeIsDark();
        const seen = new Map<string, { tone: number; wiki?: string }>();
        for (const f of m.queryRenderedFeatures({ layers: ["empires"] })) {
          const name = f.properties?.name;
          if (name && !seen.has(name))
            seen.set(name, {
              tone: f.properties?.tone ?? 0,
              wiki: f.properties?.wikipedia,
            });
        }
        const next = [...seen].map(([name, x]) => ({ name, ...x, dark }));
        setLegend((old) =>
          JSON.stringify(old) === JSON.stringify(next) ? old : next,
        );
      });
      m.on("error", (e) => {
        if (!m?.loaded() && /style|tiles/i.test(String(e.error?.message)))
          setFailed(true);
      });
      m.on("click", "sheet-places", (e) => {
        const href = e.features?.[0]?.properties?.href;
        if (href) router.push(href);
      });
      m.on("mouseenter", "sheet-places", (e) => {
        if (e.features?.[0]?.properties?.href)
          m!.getCanvas().style.cursor = "pointer";
      });
      m.on("mouseleave", "sheet-places", () => {
        m!.getCanvas().style.cursor = "";
      });
      m.once("load", () =>
        box.current
          ?.querySelector(".maplibregl-compact-show")
          ?.classList.remove("maplibregl-compact-show"),
      );
      theme = new MutationObserver(() =>
        m?.setStyle(withoutRelief(mapStyle(NO_ROUTE, drawn.current))),
      );
      theme.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "data-contrast"],
      });
      map.current = m;
    })().catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      theme?.disconnect();
      m?.remove();
      map.current = null;
    };
    // made once per place
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [here.lat, here.lon, inView]);

  // the chosen era's powers
  useEffect(() => {
    let alive = true;
    const draw = (fc: GeoJSON.FeatureCollection) => {
      if (!alive) return;
      drawn.current = fc;
      setRulers(rulersAt(fc.features as BorderFeature[], [here.lon, here.lat]));
      map.current?.setStyle(withoutRelief(mapStyle(NO_ROUTE, fc)));
    };
    if (era && BORDER_YEARS[era] !== undefined)
      loadRealms(era).then(draw, () => draw(NO_ROUTE));
    else draw(NO_ROUTE);
    return () => {
      alive = false;
    };
  }, [era, here.lat, here.lon]);

  return (
    <div className={cn(PANEL_RAISED, "overflow-hidden")}>
      <div
        className={cn(
          "grid grid-cols-1",
          // the eras' column only when there are eras to hang in it
          column && "md:grid-cols-[minmax(0,1fr)_16rem]",
        )}
      >
        <div
          className={cn(
            "relative bg-map-land md:aspect-auto md:min-h-96",
            tall ? "aspect-square" : "aspect-[4/3]",
          )}
        >
          {/* MapLibre makes its container position: relative, so it fills a box */}
          <div className="absolute inset-0">
            <div ref={box} className="size-full" />
          </div>
          {year !== undefined && (
            <p className="absolute top-2 left-2 z-10 max-w-[calc(100%-4rem)] rounded-full bg-surface-raised/90 px-2.5 py-0.5 type-ui-caption text-ink-muted shadow-raised">
              {aboutYear(year)[0].toUpperCase() + aboutYear(year).slice(1)}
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
                      style={{
                        borderColor: tint,
                        backgroundColor: `${tint}55`,
                      }}
                    />
                    <Link
                      href={powerHref(p.name)}
                      data-hover-card={`${uid}-power-${p.name}`}
                      className="text-ink link-underline"
                    >
                      {p.name}
                    </Link>
                    {/* the same hover card as a name in the text */}
                    <ChipHoverCard popId={`${uid}-power-${p.name}`}>
                      <span className="block max-w-72 leading-snug">
                        <span className="block text-xs text-ink-muted">
                          {rulers.includes(p.name)
                            ? `Held ${here.name} ${year !== undefined ? aboutYear(year) : "then"}`
                            : `A neighbour ${year !== undefined ? aboutYear(year) : "then"}`}
                        </span>
                        <span className="mt-0.5 block font-medium">
                          {p.name}
                        </span>
                        {powers[p.name] && (
                          <span className="block text-xs text-ink-muted">
                            {powers[p.name].when}
                          </span>
                        )}
                        <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                          <Link
                            href={powerHref(p.name)}
                            className="inline-flex items-center gap-0.5 text-ink link-underline"
                          >
                            {powers[p.name]
                              ? "Read about it"
                              : "See it in the Atlas"}
                            <ArrowRight aria-hidden className="size-3" />
                          </Link>
                          {p.wiki && (
                            <a
                              href={`https://en.wikipedia.org/wiki/${encodeURIComponent(p.wiki.replaceAll(" ", "_"))}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-0.5 text-ink link-underline"
                            >
                              Wikipedia
                              <ArrowUpRight aria-hidden className="size-3" />
                            </a>
                          )}
                        </span>
                      </span>
                    </ChipHoverCard>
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
        {column && (
          <div className="border-t border-rule md:border-t-0 md:border-l">
            <h3 className="px-4 pt-3 pb-1 type-ui-heading text-ink">
              Through the story
            </h3>
            <ol className="relative pb-2">
              {/* the thread the eras hang on */}
              <span
                aria-hidden
                className="pointer-events-none absolute top-7 bottom-12 left-[2.125rem] z-[1] w-px bg-rule-strong"
              />
              {eras.map((x) => {
                const on = x.era === era;
                const hasBorders = BORDER_YEARS[x.era] !== undefined;
                return (
                  <li key={x.era}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => setEra(x.era)}
                      className={cn(
                        "relative flex w-full items-start gap-3 px-4 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus",
                        on ? "bg-surface-sunken" : "hover:bg-ink/5",
                        on && rulers.length > 0 && "pb-1.5",
                      )}
                    >
                      {/* the Atlas's own era medallions (Rob, 2026-12-08) */}
                      <span className="relative z-10">
                        <EraArt era={x.era} on={on} />
                      </span>
                      <span className="min-w-0">
                        <span
                          className={cn(
                            "block type-ui-label-s",
                            on ? "text-ink" : "text-ink-muted",
                          )}
                        >
                          {x.label}
                        </span>
                        <span className="mt-0.5 block font-read text-base leading-snug text-ink">
                          {x.text}
                        </span>
                        {on && hasBorders && (
                          <span className="sr-only">
                            (its powers are drawn on the map)
                          </span>
                        )}
                      </span>
                    </button>
                    {/* who held it then, each opening its sheet or card */}
                    {on && rulers.length > 0 && (
                      <p className="bg-surface-sunken pr-4 pb-2.5 pl-[4.25rem] font-sans text-xs text-ink-muted">
                        Held by{" "}
                        {rulers.map((r, i) => (
                          <span key={r}>
                            {i > 0 && ", "}
                            {
                              <Link
                                href={powerHref(r)}
                                className="inline-flex items-center gap-0.5 font-medium text-ink link-underline"
                              >
                                {r}
                                <ArrowRight aria-hidden className="size-3" />
                              </Link>
                            }
                          </span>
                        ))}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-rule px-4 py-2.5 font-sans text-sm">
        {atlasHref && (
          <Link
            href={atlasHref}
            className="inline-flex items-center gap-1 font-medium text-ink link-underline"
          >
            <MapPin aria-hidden className="size-3.5" />
            Open in the Atlas
          </Link>
        )}
        {today.length > 0 && (
          <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="text-ink-muted">See it today:</span>
            {today.map((t) => (
              <a
                key={t.label}
                href={t.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-ink link-underline"
              >
                {t.label}
                <ArrowUpRight aria-hidden className="size-3.5" />
                <span className="sr-only"> (opens Google Maps)</span>
              </a>
            ))}
          </span>
        )}
      </div>
    </div>
  );
}
