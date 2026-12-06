"use client";
/**
 * The Atlas map: free, keyless vector tiles (OpenFreeMap, from OpenStreetMap)
 * drawn in the page's own monochrome, with the places from the books as pins.
 * A pin's ring shows how sure the identification is (solid certain, dashed
 * likely, dotted uncertain). Choosing a place, on the map or in the list,
 * flies there and opens its panel (right on wide screens, a sheet below on
 * phones); `?focus=jerusalem` opens straight to it. The timeline along the
 * bottom (the top on phones) picks a part of the story: its places stay
 * bright, the rest fade, and the map frames them; `?era=patriarchs`. A
 * journey (from the panel, or `?journey=abrams-journey`) draws a dashed line
 * through its stops in order and numbers them. Stepping through it (Prev,
 * Next, the arrow keys, or Play; `&stop=3`) flies from stop to stop, the legs
 * ahead faint until they are walked.
 */
import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as MlMap, Marker } from "maplibre-gl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AtlasPanel } from "./atlas-panel";
import { CREDIT, NO_ROUTE, mapStyle, routeOf, watchTheme } from "./map-style";
import { AtlasTimeline } from "./atlas-timeline";
import type { AtlasJourney, AtlasPlace } from "./types";
import { CONFIDENCE_LABEL } from "./types";
import { cn } from "@/lib/cn";
import { ERAS, type EraId } from "@/lib/story";

type Pinned = AtlasPlace & { at: NonNullable<AtlasPlace["at"]> };

/** Metres between two points (haversine). */
function metres(a: Pinned["at"], b: Pinned["at"]) {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLon = (b.lon - a.lon) * r;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

const reduceMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

export function AtlasMap({
  places,
  journeys,
}: {
  places: AtlasPlace[];
  journeys: AtlasJourney[];
}) {
  const pinned = useMemo(
    () => places.filter((p): p is Pinned => Boolean(p.at)),
    [places],
  );
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const [hosts, setHosts] = useState<{ place: Pinned; el: HTMLElement }[]>([]);
  const [shown, setShown] = useState<Set<string>>(new Set());
  const [focus, setFocus] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [era, setEra] = useState<EraId | null>(null);
  const [journey, setJourney] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const trip = journeys.find((j) => j.id === journey) ?? null;
  /** The stop being shown (an index), or null for the whole journey. */
  const [step, setStep] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const current = trip && step !== null ? trip.stops[step].place : null;
  // each place on the journey, with its stop numbers (Bethel is 4 and 6)
  const stepsOf = useMemo(() => {
    const m = new Map<string, number[]>();
    trip?.stops.forEach((st, i) =>
      m.set(st.place, [...(m.get(st.place) ?? []), i + 1]),
    );
    return m;
  }, [trip]);
  const route = useRef(NO_ROUTE);

  // The eras each place appears in, and how many mapped places each era has.
  const erasOf = useMemo(
    () =>
      new Map(places.map((p) => [p.id, new Set(p.appears.map((a) => a.era))])),
    [places],
  );
  const counts = useMemo(() => {
    const c = new Map<EraId, number>();
    for (const p of pinned)
      for (const e of erasOf.get(p.id) ?? []) c.set(e, (c.get(e) ?? 0) + 1);
    return c;
  }, [pinned, erasOf]);
  const inEra = useCallback(
    (id: string, e: EraId | null = era) =>
      !e || Boolean(erasOf.get(id)?.has(e)),
    [era, erasOf],
  );
  /** Bright on the map: the journey's places, else the era's. */
  const lit = useCallback(
    (id: string) => (trip ? stepsOf.has(id) : inEra(id)),
    [trip, stepsOf, inEra],
  );

  // Zoom for a place: close enough that its nearest neighbour sits apart.
  const zoomFor = useCallback(
    (p: Pinned) => {
      const near = Math.min(
        ...pinned
          .filter((q) => q.id !== p.id)
          .map((q) => metres(p.at, q.at))
          .filter((d) => d > 50),
      );
      const perPx = 156543 * Math.cos((p.at.lat * Math.PI) / 180);
      return Math.max(5, Math.min(15, Math.log2((perPx * 70) / near)));
    },
    [pinned],
  );

  const wide = () => matchMedia("(min-width: 768px)").matches;
  const padding = useCallback(
    () =>
      wide()
        ? { top: 48, bottom: 120, left: 48, right: 420 }
        : {
            top: 100,
            bottom: Math.round(innerHeight * 0.4),
            left: 24,
            right: 24,
          },
    [],
  );

  const choose = useCallback(
    (id: string | null) => {
      setFocus(id);
      const url = new URL(location.href);
      if (id) url.searchParams.set("focus", id);
      else url.searchParams.delete("focus");
      history.replaceState(history.state, "", url);
      const p = pinned.find((q) => q.id === id);
      const m = map.current;
      if (!p || !m) return;
      const to = {
        center: [p.at.lon, p.at.lat] as [number, number],
        zoom: zoomFor(p),
        padding: padding(),
      };
      if (reduceMotion()) m.jumpTo(to);
      else m.flyTo({ ...to, speed: 1.4 });
    },
    [pinned, zoomFor, padding],
  );

  /** Frames a set of places (all of them when empty). */
  const frame = useCallback(
    (set: Pinned[], jump = false) => {
      const m = map.current;
      const ps = set.length ? set : pinned;
      if (!m || !ps.length) return;
      if (ps.length === 1) {
        const to = {
          center: [ps[0].at.lon, ps[0].at.lat] as [number, number],
          zoom: 7,
          padding: padding(),
        };
        if (jump || reduceMotion()) m.jumpTo(to);
        else m.flyTo({ ...to, speed: 1.4 });
        return;
      }
      const lons = ps.map((p) => p.at.lon);
      const lats = ps.map((p) => p.at.lat);
      m.fitBounds(
        [
          [Math.min(...lons), Math.min(...lats)],
          [Math.max(...lons), Math.max(...lats)],
        ],
        {
          // a little more on the right: labels run that way
          padding: { ...padding(), right: padding().right + 72 },
          maxZoom: 10,
          duration: jump || reduceMotion() ? 0 : 1200,
        },
      );
    },
    [pinned, padding],
  );

  const chooseEra = useCallback(
    (e: EraId | null) => {
      setEra(e);
      setJourney(null);
      setStep(null);
      setPlaying(false);
      const url = new URL(location.href);
      if (e) url.searchParams.set("era", e);
      else url.searchParams.delete("era");
      url.searchParams.delete("journey");
      url.searchParams.delete("stop");
      if (focus && !inEra(focus, e)) {
        setFocus(null);
        url.searchParams.delete("focus");
      }
      history.replaceState(history.state, "", url);
      frame(pinned.filter((p) => inEra(p.id, e)));
    },
    [focus, inEra, frame, pinned],
  );

  const chooseJourney = useCallback(
    (id: string | null) => {
      const j = journeys.find((q) => q.id === id);
      setJourney(j?.id ?? null);
      setFocus(null);
      setStep(null);
      setPlaying(false);
      const url = new URL(location.href);
      url.searchParams.delete("focus");
      url.searchParams.delete("stop");
      if (j) {
        setEra(j.era);
        url.searchParams.set("era", j.era);
        url.searchParams.set("journey", j.id);
      } else url.searchParams.delete("journey");
      history.replaceState(history.state, "", url);
      const stops = new Set(j?.stops.map((st) => st.place));
      frame(pinned.filter((p) => (j ? stops.has(p.id) : inEra(p.id))));
    },
    [journeys, pinned, frame, inEra],
  );

  /** Shows one stop of the journey (null: the whole of it). */
  const goStep = useCallback(
    (i: number | null) => {
      if (!trip) return;
      setStep(i);
      setFocus(null);
      const url = new URL(location.href);
      url.searchParams.delete("focus");
      if (i === null) url.searchParams.delete("stop");
      else url.searchParams.set("stop", String(i + 1));
      history.replaceState(history.state, "", url);
      const m = map.current;
      if (!m) return;
      if (i === null) {
        const stops = new Set(trip.stops.map((st) => st.place));
        frame(pinned.filter((p) => stops.has(p.id)));
        return;
      }
      // frame the leg just walked: the stop before and this one
      const b = trip.stops[i];
      const a = trip.stops[Math.max(0, i - 1)];
      const duration = reduceMotion() ? 0 : 1600;
      if (i === 0 || (a.lat === b.lat && a.lon === b.lon))
        m.easeTo({
          center: [b.lon, b.lat],
          zoom: Math.max(m.getZoom(), 6),
          padding: padding(),
          duration,
        });
      else
        m.fitBounds(
          [
            [Math.min(a.lon, b.lon), Math.min(a.lat, b.lat)],
            [Math.max(a.lon, b.lon), Math.max(a.lat, b.lat)],
          ],
          {
            padding: { ...padding(), right: padding().right + 72 },
            maxZoom: 8,
            duration,
          },
        );
    },
    [trip, frame, pinned, padding],
  );
  /** A step the reader asked for stops Play. */
  const userStep = useCallback(
    (i: number | null) => {
      setPlaying(false);
      goStep(i);
    },
    [goStep],
  );
  const togglePlay = useCallback(() => {
    if (!trip) return;
    if (playing) return setPlaying(false);
    setPlaying(true);
    // from the start, unless partway through
    if (step === null || step === trip.stops.length - 1) goStep(0);
  }, [trip, playing, step, goStep]);

  // Play: on to the next stop after a pause long enough to read it.
  useEffect(() => {
    if (!playing || !trip || step === null) return;
    const last = trip.stops.length - 1;
    if (step >= last) return;
    const t = setTimeout(() => {
      goStep(step + 1);
      if (step + 1 >= last) setPlaying(false);
    }, 4000);
    return () => clearTimeout(t);
  }, [playing, trip, step, goStep]);

  // Draw the journey's line (or none) once the map is ready.
  useEffect(() => {
    route.current = trip ? routeOf(trip.stops, step ?? undefined) : NO_ROUTE;
    if (!ready) return;
    (map.current?.getSource("route") as GeoJSONSource | undefined)?.setData(
      route.current,
    );
  }, [trip, step, ready]);

  // Labels: show as many as fit, busiest places first, the chosen one always.
  const placeLabels = useCallback(() => {
    const m = map.current;
    if (!m) return;
    const order = pinned
      .filter((p) => lit(p.id) || p.id === focus)
      .sort(
        (a, b) =>
          Number(b.id === focus) - Number(a.id === focus) ||
          Number(b.id === current) - Number(a.id === current) ||
          b.appears.length - a.appears.length,
      );
    // every bright dot is taken first, so no label covers another place's
    // pin (a faded one may sit under a label)
    const taken = order.map((p) => {
      const { x, y } = m.project([p.at.lon, p.at.lat]);
      return { id: p.id, x1: x - 9, y1: y - 9, x2: x + 9, y2: y + 9 };
    });
    const next = new Set<string>();
    for (const p of order) {
      const { x, y } = m.project([p.at.lon, p.at.lat]);
      const w = p.name.length * 7 + 16;
      const r = { x1: x + 8, y1: y - 9, x2: x + 8 + w, y2: y + 9 };
      if (
        taken.some(
          (t) =>
            t.id !== p.id &&
            r.x1 < t.x2 &&
            r.x2 > t.x1 &&
            r.y1 < t.y2 &&
            r.y2 > t.y1,
        )
      )
        continue;
      taken.push({ id: p.id, ...r });
      next.add(p.id);
    }
    setShown(next);
  }, [pinned, focus, current, lit]);
  const labelsRef = useRef(placeLabels);
  useEffect(() => {
    labelsRef.current = placeLabels;
    placeLabels();
  }, [placeLabels]);

  useEffect(() => {
    let alive = true;
    const markers: Marker[] = [];
    let observer: MutationObserver | undefined;
    (async () => {
      const ml = await import("maplibre-gl");
      if (!alive || !box.current) return;
      const m = new ml.Map({
        container: box.current,
        style: mapStyle(),
        bounds: [
          [
            Math.min(...pinned.map((p) => p.at.lon)),
            Math.min(...pinned.map((p) => p.at.lat)),
          ],
          [
            Math.max(...pinned.map((p) => p.at.lon)),
            Math.max(...pinned.map((p) => p.at.lat)),
          ],
        ],
        fitBoundsOptions: { padding: padding() },
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        renderWorldCopies: false,
      });
      m.touchZoomRotate.disableRotation();
      // bottom left: the place panel covers the right
      m.addControl(
        new ml.AttributionControl({ compact: true, customAttribution: CREDIT }),
        "bottom-left",
      );
      m.addControl(
        new ml.NavigationControl({ showCompass: false }),
        "top-left",
      );
      m.on("error", (e) => {
        // tiles that fail to load leave the pins usable; only a dead style is fatal
        if (!m.isStyleLoaded() && /style|source/i.test(String(e.error)))
          setFailed(true);
      });
      map.current = m;

      // Places that share a spot (Moriah and the temple) sit side by side.
      const seen = new Map<string, number>();
      const made = pinned.map((place) => {
        const key = `${place.at.lat.toFixed(3)},${place.at.lon.toFixed(3)}`;
        const n = seen.get(key) ?? 0;
        seen.set(key, n + 1);
        const el = document.createElement("div");
        markers.push(
          new ml.Marker({
            element: el,
            anchor: "left",
            offset: [n * 16 - 8, 0],
          })
            .setLngLat([place.at.lon, place.at.lat])
            .addTo(m),
        );
        return { place, el };
      });
      setHosts(made);
      m.on("move", () => labelsRef.current());
      m.on("load", () => {
        setReady(true);
        labelsRef.current();
        // the credit starts folded: the (i) opens it
        box.current
          ?.querySelector(".maplibregl-compact-show")
          ?.classList.remove("maplibregl-compact-show");
      });

      const startEra = new URLSearchParams(location.search).get("era");
      const known = ERAS.find((e) => e.id === startEra && counts.get(e.id));
      if (known) {
        setEra(known.id);
        frame(
          pinned.filter((p) => erasOf.get(p.id)?.has(known.id)),
          true,
        );
      }
      const startTrip = journeys.find(
        (j) => j.id === new URLSearchParams(location.search).get("journey"),
      );
      if (startTrip) {
        setJourney(startTrip.id);
        setEra(startTrip.era);
        const n = Number(new URLSearchParams(location.search).get("stop"));
        const at = startTrip.stops[n - 1];
        if (Number.isInteger(n) && at) {
          setStep(n - 1);
          m.jumpTo({ center: [at.lon, at.lat], zoom: 7, padding: padding() });
        } else {
          const stops = new Set(startTrip.stops.map((st) => st.place));
          frame(
            pinned.filter((p) => stops.has(p.id)),
            true,
          );
        }
      }
      const start = new URLSearchParams(location.search).get("focus");
      if (start && pinned.some((p) => p.id === start)) {
        setFocus(start);
        const p = pinned.find((q) => q.id === start)!;
        m.jumpTo({
          center: [p.at.lon, p.at.lat],
          zoom: zoomFor(p),
          padding: padding(),
        });
      } else if (start && places.some((p) => p.id === start)) {
        setFocus(start);
      }

      // The theme can change while the map is open.
      observer = watchTheme(m, () => route.current);
    })().catch(() => setFailed(true));
    return () => {
      alive = false;
      observer?.disconnect();
      markers.forEach((k) => k.remove());
      map.current?.remove();
      map.current = null;
    };
    // the map is made once; places come from the server and do not change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chosen = places.find((p) => p.id === focus) ?? null;

  return (
    <div className="atlas atlas-full relative h-[calc(100dvh-10rem)] min-h-[30rem] overflow-hidden border-y border-rule md:rounded-lg md:border">
      {/* MapLibre makes its container position: relative, so it fills a box */}
      <div className="absolute inset-0">
        <div
          ref={box}
          className="size-full"
          role="region"
          aria-label="Map of the places in the books so far"
        />
      </div>
      {failed && (
        <p className="absolute inset-x-0 top-1/3 mx-auto max-w-sm rounded-md bg-surface-raised p-4 text-center type-ui-body text-ink-muted shadow-raised">
          The map could not load. The places are all in the list.
        </p>
      )}
      {hosts.map(({ place, el }) =>
        createPortal(
          <Pin
            place={place}
            label={shown.has(place.id)}
            chosen={place.id === focus}
            here={place.id === current}
            faded={!lit(place.id) && place.id !== focus}
            steps={stepsOf.get(place.id)}
            onChoose={() => choose(place.id)}
          />,
          el,
          place.id,
        ),
      )}
      <AtlasTimeline
        counts={counts}
        era={era}
        onEra={chooseEra}
        className="absolute inset-x-2 top-2 z-20 md:inset-x-auto md:top-auto md:right-[calc(23rem+1.5rem)] md:bottom-3 md:left-3"
      />
      <AtlasPanel
        places={places}
        journeys={journeys}
        era={era}
        journey={trip}
        step={step}
        playing={playing}
        chosen={chosen}
        onChoose={choose}
        onJourney={chooseJourney}
        onStep={userStep}
        onPlay={togglePlay}
      />
    </div>
  );
}

function Pin({
  place,
  label,
  chosen,
  here,
  faded,
  steps,
  onChoose,
}: {
  place: Pinned;
  label: boolean;
  chosen: boolean;
  /** The journey's current stop. */
  here: boolean;
  faded: boolean;
  /** Its stop numbers on the journey shown. */
  steps?: number[];
  onChoose: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onChoose}
      aria-pressed={chosen}
      className={cn(
        "atlas-pin group flex items-center gap-1.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        (chosen || here) && "z-10",
        faded && "opacity-30 hover:opacity-100 focus-visible:opacity-100",
      )}
      data-confidence={place.at.confidence}
    >
      <span
        aria-hidden
        className={cn(
          "atlas-dot block size-4 shrink-0 rounded-full border-2 border-ink",
          chosen || here ? "bg-ink" : "bg-page",
        )}
      />
      <span
        className={cn(
          "rounded-sm bg-page/85 px-1 font-ui text-xs leading-5 font-semibold whitespace-nowrap text-ink transition-opacity",
          label || chosen || here ? "opacity-100" : "sr-only",
        )}
      >
        {steps?.map((n) => (
          <span
            key={n}
            className="mr-1 inline-block min-w-4 rounded-full bg-ink px-1 text-center text-[0.625rem] leading-4 text-page tabular-nums"
          >
            <span className="sr-only">stop </span>
            {n}
          </span>
        ))}
        {place.name}
        <span className="sr-only">
          , {CONFIDENCE_LABEL[place.at.confidence].toLowerCase()}
          {faded && ", outside this part of the story"}
        </span>
      </span>
    </button>
  );
}
