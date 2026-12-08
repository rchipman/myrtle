"use client";
/**
 * The Atlas: a map that fills the screen, with free, keyless vector tiles
 * (OpenFreeMap, from OpenStreetMap) drawn in the page's own monochrome, and
 * the places from the books as pins. A pin's ring shows how sure the
 * identification is (solid certain, dashed likely, dotted uncertain).
 * Pointing at a pin shows a card; choosing it, on the map or in the list,
 * flies there and slides its details out on the right (a sheet on phones);
 * `?focus=jerusalem` opens straight to it. The list of places and journeys
 * slides out on the left.
 *
 * The timeline docked along the bottom picks a part of the story: its places
 * stay bright, the rest fade, and the map frames them; `?era=patriarchs`.
 * An era with a story of its own opens its own timeline above the eras: its
 * moments (The Whole Story's sessions) and journeys. A moment lights and
 * frames its places; `&moment=abrams-call`. A journey (`?journey=`) draws a
 * dashed line through its stops in order and numbers them. Stepping through
 * it (Prev, Next, the arrow keys, or Play; `&stop=3`) flies from stop to
 * stop, the legs ahead faint until they are walked.
 */
import { ArtSwap } from "@/components/myrtle/art-swap";
import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as MlMap, Marker } from "maplibre-gl";
import { ChevronDown, ChevronUp, Globe2, List, X } from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal, preconnect } from "react-dom";
import {
  EventDetail,
  JourneyDetail,
  MomentDetail,
  PlaceDetail,
  PlaceList,
  PowerDetail,
  type PowerLink,
} from "./atlas-panel";
import {
  POWER_TINTS,
  CREDIT,
  NO_ROUTE,
  addPatterns,
  mapStyle,
  routeOf,
  themeIsDark,
  watchTheme,
} from "./map-style";
import { AtlasTimeline, EraArt } from "./atlas-timeline";
import type {
  AtlasJourney,
  AtlasMoment,
  AtlasPlace,
  AtlasPower,
  AtlasWorldEvent,
} from "./types";
import { CONFIDENCE_LABEL } from "./types";
import { Portrait } from "@/components/myrtle/portrait";
import { FocusJourneyBadge } from "@/components/shell/journey-badge";
import { cn } from "@/lib/cn";
import {
  MINI_ERA,
  MINI_PLACES,
  MINI_POP,
  type MiniPop,
} from "@/lib/mini-reader";
import { ERA_YEARS, ERAS, type EraId } from "@/lib/story";
import {
  BORDER_YEARS,
  EVENT_BORDERS_URL,
  bordersUrl,
  type EventBorders,
  rulersAt,
  type BorderFeature,
} from "@/lib/borders";

type Pinned = AtlasPlace & { at: NonNullable<AtlasPlace["at"]> };
/** Anything framed on the map: a place's pin or a world event's. */
type Spot = { at: { lat: number; lon: number } };
const spotOf = (e: AtlasWorldEvent): Spot => ({
  at: { lat: e.lat, lon: e.lon },
});

/** World events inside an era's years (all of them with no era chosen). */
function eventsIn(events: AtlasWorldEvent[], era: EraId | null) {
  const span = era ? ERA_YEARS[era] : undefined;
  if (span === null) return [];
  if (!span) return events;
  return events.filter((e) => e.to >= span[0] && e.from <= span[1]);
}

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

/**
 * The map library (about 1 MB), fetched as soon as this module loads rather
 * than after the page hydrates (Rob, 2026-12-07: "atlas is also pretty slow
 * to load").
 */
const maplibre =
  typeof window === "undefined" ? undefined : import("maplibre-gl");

export function AtlasMap({
  places,
  journeys,
  moments,
  events,
  powers,
}: {
  places: AtlasPlace[];
  journeys: AtlasJourney[];
  moments: AtlasMoment[];
  /** Elsewhere in the world (content/world-events.json). */
  events: AtlasWorldEvent[];
  /** The powers' cards, by Cliopatria name (content/powers.json). */
  powers: Record<string, AtlasPower>;
}) {
  // the tile hosts, reached while the library loads
  preconnect("https://tiles.openfreemap.org", { crossOrigin: "anonymous" });
  preconnect("https://elevation-tiles-prod.s3.amazonaws.com", {
    crossOrigin: "anonymous",
  });
  const pinned = useMemo(
    () => places.filter((p): p is Pinned => Boolean(p.at)),
    [places],
  );
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  /** Each marker's own element (MapLibre places it, not React), by place. */
  const pinEls = useRef(new Map<string, HTMLElement>());
  const [hosts, setHosts] = useState<{ place: Pinned; el: HTMLElement }[]>([]);
  const [eventHosts, setEventHosts] = useState<
    { event: AtlasWorldEvent; el: HTMLElement }[]
  >([]);
  /** "Elsewhere in the world" on (`?world=1`), and the event chosen. */
  const [world, setWorld] = useState(false);
  const [eventId, setEventId] = useState<string | null>(null);
  const [shown, setShown] = useState<Set<string>>(new Set());
  const [focus, setFocus] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [era, setEra] = useState<EraId | null>(null);
  /** The chosen era's borders (none for an era without them), and its year. */
  const [realm, setRealm] = useState<{
    era: EraId;
    year: number;
    features: BorderFeature[];
  } | null>(null);
  const empires = useRef<GeoJSON.FeatureCollection>(NO_ROUTE);
  /** The powers each world event names, loaded with the world events. */
  const [realmsOf, setRealmsOf] = useState<EventBorders | null>(null);
  const realmLines = useRef<GeoJSON.FeatureCollection>(NO_ROUTE);
  /** The era's power under the pointer, for its hover card. */
  const [power, setPower] = useState<{
    name: string;
    /** Its tint in the theme shown. */
    color: string;
    x: number;
    y: number;
    /** Near the map's right edge: the card goes to the pointer's left. */
    flip: boolean;
  } | null>(null);
  /** The power whose card is open (`?power=`), over whatever was open. */
  const [powerName, setPowerName] = useState<string | null>(null);
  /** The world event pointed at, whose powers are outlined. */
  const [pointed, setPointed] = useState<string | null>(null);
  const realms = useRef(new Map<EraId, GeoJSON.FeatureCollection>());
  const [journey, setJourney] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  /** The moment chosen on an era's timeline, and the one pointed at. */
  const [moment, setMoment] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const beat = moments.find((m) => m.id === moment) ?? null;
  const dock = useRef<HTMLDivElement>(null);
  const [dockH, setDockH] = useState(96);
  /** The era strip folded down to one small button, to give the map room. */
  const [small, setSmall] = useState(false);
  /** Listening folds it once; after that the reader decides. */
  const foldedForListening = useRef(false);
  // the mini player drops into the corner the folded strip leaves free
  useEffect(() => {
    const html = document.documentElement;
    html.toggleAttribute("data-eras-folded", small);
    return () => html.removeAttribute("data-eras-folded");
  }, [small]);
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
  /** Bright on the map: a moment pointed at, the journey's places, the
   * moment's, else the era's. */
  const lit = useCallback(
    (id: string) => {
      const peek = moments.find((m) => m.id === preview);
      if (peek) return peek.places.includes(id);
      if (trip) return stepsOf.has(id);
      if (beat) return beat.places.includes(id);
      return inEra(id);
    },
    [moments, preview, trip, stepsOf, beat, inEra],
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
  // What covers the map, for framing: read when the camera moves.
  const cover = useRef({ list: false, detail: false, dock: 96 });
  const padding = useCallback(() => {
    const c = cover.current;
    // the dock grows when an era opens its own timeline: measure it now
    if (dock.current) c.dock = dock.current.offsetHeight;
    return wide()
      ? {
          top: 80,
          bottom: c.dock + 40,
          left: c.list ? 400 : 48,
          right: c.detail ? 440 : 64,
        }
      : {
          top: 80,
          bottom:
            c.detail || c.list ? Math.round(innerHeight * 0.55) : c.dock + 24,
          left: 24,
          right: 24,
        };
  }, []);

  const choose = useCallback(
    /** `maxZoom`: no closer than this (following a reading, the region stays in view). */
    (id: string | null, maxZoom = 15) => {
      setFocus(id);
      if (id && !wide()) setListOpen(false);
      cover.current.detail = Boolean(id) || cover.current.detail;
      setPowerName(null);
      const url = new URL(location.href);
      url.searchParams.delete("power");
      if (id) url.searchParams.set("focus", id);
      else url.searchParams.delete("focus");
      history.replaceState(history.state, "", url);
      const p = pinned.find((q) => q.id === id);
      const m = map.current;
      if (!p || !m) return;
      const to = {
        center: [p.at.lon, p.at.lat] as [number, number],
        zoom: Math.min(zoomFor(p), maxZoom),
        padding: padding(),
      };
      if (reduceMotion()) m.jumpTo(to);
      else m.flyTo({ ...to, speed: 1.4 });
    },
    [pinned, zoomFor, padding],
  );

  /** Frames a set of places (all of them when empty). */
  const frame = useCallback(
    (set: Spot[], jump = false) =>
      // after React has drawn what changed (an era's timeline in the dock,
      // a slide-out), so the padding sees the map as it will be
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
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
        }),
      ),
    [pinned, padding],
  );

  // the mini reader reading aloud: the map goes to the place each verse
  // newly names (lib/mini-reader.ts) and opens its card; a verse naming
  // only places already passed leaves the map where it is
  const lastRead = useRef<string[]>([]);
  /** The place the reading took the map to, and the powers told of so far. */
  const followedTo = useRef<string | null>(null);
  const toldPowers = useRef(new Set<string>());
  const followReading = useEffectEvent((e: Event) => {
    const ids = (e as CustomEvent<string[]>).detail;
    const fresh = ids.filter((id) => !lastRead.current.includes(id));
    lastRead.current = ids;
    const to = fresh.findLast((id) => pinned.some((p) => p.id === id));
    if (!to) return;
    followedTo.current = to;
    choose(to, 7.5);
  });
  useEffect(() => {
    const on = (e: Event) => followReading(e);
    window.addEventListener(MINI_PLACES, on);
    return () => window.removeEventListener(MINI_PLACES, on);
  }, []);

  const chooseEra = useCallback(
    (e: EraId | null) => {
      setEra(e);
      setJourney(null);
      setMoment(null);
      setPreview(null);
      setStep(null);
      setPlaying(false);
      setPowerName(null);
      const url = new URL(location.href);
      url.searchParams.delete("power");
      if (e) url.searchParams.set("era", e);
      else url.searchParams.delete("era");
      url.searchParams.delete("journey");
      url.searchParams.delete("moment");
      url.searchParams.delete("stop");
      if (focus && !inEra(focus, e)) {
        setFocus(null);
        url.searchParams.delete("focus");
      }
      history.replaceState(history.state, "", url);
      frame([
        ...pinned.filter((p) => inEra(p.id, e)),
        ...(world ? eventsIn(events, e).map(spotOf) : []),
      ]);
    },
    [focus, inEra, frame, pinned, world, events],
  );

  // a chapter read aloud on the Atlas: the map turns to its era
  const readEra = useEffectEvent((e: Event) => {
    const to = (e as CustomEvent<EraId>).detail;
    lastRead.current = [];
    toldPowers.current = new Set();
    if (!foldedForListening.current) {
      foldedForListening.current = true;
      setSmall(true);
    }
    if (to !== era) chooseEra(to);
  });
  useEffect(() => {
    const on = (e: Event) => readEra(e);
    window.addEventListener(MINI_ERA, on);
    return () => window.removeEventListener(MINI_ERA, on);
  }, []);

  const chooseJourney = useCallback(
    (id: string | null) => {
      const j = journeys.find((q) => q.id === id);
      setJourney(j?.id ?? null);
      setMoment(null);
      setFocus(null);
      setStep(null);
      setPlaying(false);
      if (j && !wide()) setListOpen(false);
      cover.current.detail = Boolean(j);
      setPowerName(null);
      const url = new URL(location.href);
      url.searchParams.delete("power");
      url.searchParams.delete("focus");
      url.searchParams.delete("stop");
      url.searchParams.delete("moment");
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

  /** Chooses a moment of the era's timeline: lights and frames its places. */
  const chooseMoment = useCallback(
    (id: string | null) => {
      const b = moments.find((m) => m.id === id) ?? null;
      setMoment(b?.id ?? null);
      setPreview(null);
      setJourney(null);
      setFocus(null);
      setStep(null);
      setPlaying(false);
      if (b && !wide()) setListOpen(false);
      cover.current.detail = Boolean(b);
      setPowerName(null);
      const url = new URL(location.href);
      url.searchParams.delete("power");
      url.searchParams.delete("focus");
      url.searchParams.delete("journey");
      url.searchParams.delete("stop");
      if (b) url.searchParams.set("moment", b.id);
      else url.searchParams.delete("moment");
      history.replaceState(history.state, "", url);
      const set = b
        ? pinned.filter((p) => b.places.includes(p.id))
        : pinned.filter((p) => inEra(p.id));
      // a moment no one can map leaves the map where it is
      if (!b || set.length) frame(set);
    },
    [moments, pinned, inEra, frame],
  );

  /** Opens a power's card, over whatever detail is open. */
  const showPower = useCallback((name: string) => {
    setPowerName(name);
    if (!wideNow()) setListOpen(false);
    cover.current.detail = true;
    const url = new URL(location.href);
    url.searchParams.set("power", name);
    history.replaceState(history.state, "", url);
  }, []);
  /** Back from a power's card to what it was opened from. */
  const closePower = useCallback(() => {
    setPowerName(null);
    const url = new URL(location.href);
    url.searchParams.delete("power");
    history.replaceState(history.state, "", url);
  }, []);
  const powerLink = useMemo<PowerLink>(
    () => ({ has: (n) => n in powers, open: showPower }),
    [powers, showPower],
  );
  // the map's handlers are bound once, at load: they read these
  const hasCard = useRef(powerLink.has);
  const openPower = useRef(showPower);
  useEffect(() => {
    hasCard.current = powerLink.has;
    openPower.current = showPower;
  }, [powerLink, showPower]);

  // The power whose card is open stays deepened on the era's map.
  useEffect(() => {
    const m = map.current;
    if (!ready || !m || !powerName || !m.getSource("empires")) return;
    m.setFeatureState({ source: "empires", id: powerName }, { open: true });
    // out of sight (opened from a link or another card): bring it into view
    const shape = realm?.features.find(
      (f) => f.properties.name === powerName && !f.properties.label,
    );
    if (shape) {
      const pts = (
        shape.geometry.type === "Polygon"
          ? [shape.geometry.coordinates as number[][][]]
          : (shape.geometry.coordinates as number[][][][])
      ).flatMap((poly) => poly[0]);
      const xs = pts.map((p) => p[0]),
        ys = pts.map((p) => p[1]);
      const box: [[number, number], [number, number]] = [
        [Math.min(...xs), Math.min(...ys)],
        [Math.max(...xs), Math.max(...ys)],
      ];
      const view = m.getBounds();
      const seen =
        box[0][0] < view.getEast() &&
        box[1][0] > view.getWest() &&
        box[0][1] < view.getNorth() &&
        box[1][1] > view.getSouth();
      if (!seen)
        m.fitBounds(box, {
          padding: padding(),
          maxZoom: 6,
          duration: reduceMotion() ? 0 : 1200,
        });
    }
    return () => {
      if (m.getSource("empires"))
        m.setFeatureState(
          { source: "empires", id: powerName },
          { open: false },
        );
    };
  }, [powerName, ready, realm, padding]);

  /** Closes the detail: the place, journey or moment shown. */
  const closeDetail = useCallback(() => {
    cover.current.detail = false;
    setFocus(null);
    setEventId(null);
    setPowerName(null);
    setJourney(null);
    setMoment(null);
    setStep(null);
    setPlaying(false);
    const url = new URL(location.href);
    for (const k of ["focus", "journey", "moment", "stop", "event", "power"])
      url.searchParams.delete(k);
    history.replaceState(history.state, "", url);
  }, []);

  /** Back from a place to the journey or moment it was chosen from. */
  const back = useCallback(() => {
    setFocus(null);
    const url = new URL(location.href);
    url.searchParams.delete("focus");
    history.replaceState(history.state, "", url);
  }, []);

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

  // An era's borders: fetched once each, drawn while the era is chosen.
  useEffect(() => {
    let live = true;
    const draw = (data: GeoJSON.FeatureCollection) => {
      empires.current = data;
      const m = map.current;
      if (!ready || !m) return;
      (m.getSource("empires") as GeoJSONSource | undefined)?.setData(data);
      if (m.getLayer("borders"))
        m.setLayoutProperty(
          "borders",
          "visibility",
          data.features.length ? "none" : "visible",
        );
    };
    const year = era ? BORDER_YEARS[era] : undefined;
    if (!era || year === undefined) {
      draw(NO_ROUTE);
      return;
    }
    const known = realms.current.get(era);
    const got = known
      ? Promise.resolve(known)
      : fetch(bordersUrl(era)).then(
          (r) => r.json() as Promise<GeoJSON.FeatureCollection>,
        );
    got
      .then((data) => {
        realms.current.set(era, data);
        if (!live) return;
        draw(data);
        setRealm({
          era,
          year,
          features: data.features as unknown as BorderFeature[],
        });
      })
      // without borders the map still works
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [era, ready]);

  // The powers a world event names: fetched once the world events show.
  useEffect(() => {
    if (!world || realmsOf) return;
    let live = true;
    fetch(EVENT_BORDERS_URL)
      .then((r) => r.json() as Promise<EventBorders>)
      .then((d) => live && setRealmsOf(d))
      // without them the pins still work
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [world, realmsOf]);

  // The Bible's own story shown (a moment pointed at, the journey, the
  // chosen moment): the powers whose borders, in the era's year, hold its
  // places. Where the borders reach none of them (Canaan before the
  // kingdoms), nothing is outlined.
  const story = useMemo(() => {
    if (!realm || realm.era !== era) return null;
    const peek = moments.find((m) => m.id === preview);
    const spots: [number, number][] = trip
      ? trip.stops.map((s) => [s.lon, s.lat])
      : (peek ?? beat)
        ? pinned
            .filter((p) => (peek ?? beat)!.places.includes(p.id))
            .map((p) => [p.at.lon, p.at.lat])
        : [];
    if (!spots.length) return null;
    const names = [
      ...new Set(spots.flatMap((at) => rulersAt(realm.features, at))),
    ];
    return {
      year: realm.year,
      names,
      features: realm.features.filter(
        (f) => !f.properties.label && names.includes(f.properties.name),
      ),
    };
  }, [realm, era, moments, preview, trip, beat, pinned]);

  // Outline the powers of the world event pointed at, or else of the chosen
  // one, or else of the story shown.
  const outlined = world ? (pointed ?? eventId) : null;
  useEffect(() => {
    const own = outlined ? (realmsOf?.events[outlined] ?? []) : [];
    const data: GeoJSON.FeatureCollection = {
      type: "FeatureCollection",
      features: own.length
        ? own.flatMap((r) => {
            const geometry = realmsOf?.shapes[r.shape];
            return geometry
              ? [{ type: "Feature", properties: { name: r.name }, geometry }]
              : [];
          })
        : ((story?.features ?? []) as GeoJSON.Feature[]),
    };
    realmLines.current = data;
    if (!ready) return;
    (map.current?.getSource("realms") as GeoJSONSource | undefined)?.setData(
      data,
    );
  }, [outlined, realmsOf, story, ready]);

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
      const ml = await (maplibre ?? import("maplibre-gl"));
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
      addPatterns(m);
      // top right, under the theme switch: the dock takes the bottom
      m.addControl(
        new ml.NavigationControl({ showCompass: false }),
        "top-right",
      );
      m.addControl(
        new ml.AttributionControl({ compact: true, customAttribution: CREDIT }),
        "top-right",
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
      setEventHosts(
        events.map((event) => {
          const el = document.createElement("div");
          markers.push(
            new ml.Marker({ element: el, anchor: "left", offset: [-8, 0] })
              .setLngLat([event.lon, event.lat])
              .addTo(m),
          );
          return { event, el };
        }),
      );
      for (const { place, el } of made) pinEls.current.set(place.id, el);
      m.on("move", () => labelsRef.current());
      m.on("load", () => {
        setReady(true);
        labelsRef.current();
        // the credit starts folded: the (i) opens it
        box.current
          ?.querySelector(".maplibregl-compact-show")
          ?.classList.remove("maplibregl-compact-show");
      });

      const q = new URLSearchParams(location.search);
      if (q.get("world") === "1" || q.get("event")) {
        setWorld(true);
        const ev = events.find((x) => x.id === q.get("event"));
        if (ev) {
          setEventId(ev.id);
          cover.current.detail = true;
        }
      }
      const startPower = q.get("power");
      if (startPower && hasCard.current(startPower)) {
        setPowerName(startPower);
        cover.current.detail = true;
      }
      const startEra = new URLSearchParams(location.search).get("era");
      const known = ERAS.find((e) => e.id === startEra && counts.get(e.id));
      if (known) {
        setEra(known.id);
        frame(
          [
            ...pinned.filter((p) => erasOf.get(p.id)?.has(known.id)),
            ...(q.get("world") === "1"
              ? eventsIn(events, known.id).map(spotOf)
              : []),
          ],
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
      const startBeat = moments.find(
        (b) => b.id === new URLSearchParams(location.search).get("moment"),
      );
      if (startBeat && !startTrip) {
        setMoment(startBeat.id);
        setEra(startBeat.era);
        cover.current.detail = true;
        const set = pinned.filter((p) => startBeat.places.includes(p.id));
        if (set.length) frame(set, true);
      }
      if (startTrip) cover.current.detail = true;
      const start = new URLSearchParams(location.search).get("focus");
      if (start && places.some((p) => p.id === start))
        cover.current.detail = true;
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

      // An era's power under a mouse pointer deepens and gets its card.
      let hot: string | null = null;
      let tone = "";
      const cool = () => {
        if (hot)
          m.setFeatureState({ source: "empires", id: hot }, { hover: false });
        hot = null;
        m.getCanvas().style.cursor = "";
      };
      m.on("mousemove", "empires", (e) => {
        const f = e.features?.[0];
        const name = f?.properties?.name as string | undefined;
        if (!f || !name) return;
        if (hot !== name) {
          cool();
          hot = name;
          m.setFeatureState({ source: "empires", id: name }, { hover: true });
          tone =
            POWER_TINTS[themeIsDark() ? "ink" : "paper"][
              Number(f.properties.tone ?? 0)
            ];
          m.getCanvas().style.cursor = hasCard.current(name) ? "pointer" : "";
        }
        // over a pin, whose own card opens rightward from it (leftward near
        // the screen's right edge, as the pin decides): this card sits
        // beside the pin on the other side, so both show
        const pin = (e.originalEvent.target as Element)
          .closest(".maplibregl-marker")
          ?.querySelector("button")
          ?.getBoundingClientRect();
        if (pin) {
          const box = m.getContainer().getBoundingClientRect();
          const leftward = pin.left > innerWidth - 320;
          setPower({
            name,
            color: tone,
            // the card stands 16px off x: 8px clear of the pin's edge
            x: leftward ? pin.right - box.left - 8 : pin.left - box.left + 8,
            y: pin.top - box.top - 16,
            flip: !leftward,
          });
          return;
        }
        setPower({
          name,
          color: tone,
          x: e.point.x,
          y: e.point.y,
          // the open detail covers the map's right edge on a wide screen
          flip:
            e.point.x >
            m.getContainer().clientWidth -
              280 -
              (cover.current.detail && wideNow() ? 400 : 0),
        });
      });
      m.on("mouseleave", "empires", () => {
        cool();
        setPower(null);
      });
      // ...and a click (or tap) on it opens its card, where it has one
      m.on("click", "empires", (e) => {
        // a pin over the power takes its own click
        if ((e.originalEvent.target as Element).tagName !== "CANVAS") return;
        const name = e.features?.[0]?.properties?.name as string | undefined;
        if (name && hasCard.current(name)) openPower.current(name);
      });

      // The theme can change while the map is open.
      observer = watchTheme(
        m,
        () => route.current,
        () => empires.current,
        () => realmLines.current,
      );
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
  const ruled =
    chosen?.at && realm && realm.era === era
      ? {
          year: realm.year,
          names: rulersAt(realm.features, [chosen.at.lon, chosen.at.lat]),
        }
      : undefined;
  // the reading took the map here: a note on the power over it then, once
  // each a chapter (with its card's years when it has one)
  const ruledKey = ruled?.names.join("|") ?? "";
  const ruledYear = ruled?.year;
  useEffect(() => {
    if (!chosen || chosen.id !== followedTo.current || !ruledKey) return;
    const name = ruledKey.split("|").find((n) => !toldPowers.current.has(n));
    if (!name || ruledYear === undefined) return;
    toldPowers.current.add(name);
    const year =
      ruledYear < 0 ? `about ${-ruledYear} BC` : `about AD ${ruledYear}`;
    const card = powers[name];
    const detail: MiniPop = {
      at: 0,
      kind: "power",
      title: card?.name ?? name,
      text: `${chosen.name} lay within its borders, ${year}.${card ? ` The empire: ${card.when}.` : ""}`,
    };
    window.dispatchEvent(new CustomEvent(MINI_POP, { detail }));
  }, [chosen, ruledKey, ruledYear, powers]);

  const shownEvents = useMemo(
    () => (world ? eventsIn(events, era) : []),
    [world, events, era],
  );
  const happening = chosen
    ? null
    : (shownEvents.find((e) => e.id === eventId) ?? null);
  const opened = powerName ? (powers[powerName] ?? null) : null;
  const detail = Boolean(opened || chosen || trip || beat || happening);
  const heading = useRef<HTMLHeadingElement>(null);

  // Keep what covers the map in step, for framing.
  useEffect(() => {
    cover.current.list = listOpen;
  }, [listOpen]);
  useEffect(() => {
    const d = dock.current;
    if (!d) return;
    const o = new ResizeObserver(() => {
      cover.current.dock = d.offsetHeight;
      setDockH(d.offsetHeight);
    });
    o.observe(d);
    return () => o.disconnect();
  }, []);
  // A detail that opens takes the focus to its heading.
  useEffect(() => {
    if (opened || chosen || trip || beat || happening)
      heading.current?.focus({ preventScroll: true });
  }, [opened, chosen, trip, beat, happening]);
  // The hovered pin rides above its neighbours.
  useEffect(() => {
    stack(pinEls.current, hover, focus);
  }, [hosts, hover, focus]);

  /** Elsewhere in the world on or off: frames the era with its events. */
  const toggleWorld = () => {
    const on = !world;
    setWorld(on);
    if (!on) setEventId(null);
    const url = new URL(location.href);
    if (on) url.searchParams.set("world", "1");
    else {
      url.searchParams.delete("world");
      url.searchParams.delete("event");
    }
    history.replaceState(history.state, "", url);
    if (on)
      frame([
        ...pinned.filter((p) => inEra(p.id)),
        ...eventsIn(events, era).map(spotOf),
      ]);
  };
  const chooseEvent = (id: string) => {
    setFocus(null);
    setJourney(null);
    setMoment(null);
    setEventId(id);
    if (!wide()) setListOpen(false);
    cover.current.detail = true;
    setPowerName(null);
    const url = new URL(location.href);
    url.searchParams.delete("power");
    for (const k of ["focus", "journey", "moment", "stop"])
      url.searchParams.delete(k);
    url.searchParams.set("event", id);
    history.replaceState(history.state, "", url);
    const e = events.find((x) => x.id === id);
    const m = map.current;
    if (!e || !m) return;
    const to = {
      center: [e.lon, e.lat] as [number, number],
      zoom: Math.max(m.getZoom(), 4),
      padding: padding(),
    };
    if (reduceMotion()) m.jumpTo(to);
    else m.flyTo({ ...to, speed: 1.4 });
  };

  const toggleList = () => {
    // phones have room for one sheet: the list replaces the detail
    if (!listOpen && !wide() && detail) closeDetail();
    setListOpen(!listOpen);
  };

  return (
    <div
      className="atlas atlas-full fixed inset-0 overflow-hidden bg-map-land"
      data-detail={detail || undefined}
      style={{ "--dock": `${dockH}px` } as React.CSSProperties}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        if (focus && (trip || beat)) back();
        else if (detail) closeDetail();
        else if (listOpen) setListOpen(false);
      }}
    >
      {/* MapLibre makes its container position: relative, so it fills a box */}
      <div className="absolute inset-0">
        <div
          ref={box}
          className="size-full"
          role="region"
          aria-label="Map of the places in the books so far"
        />
      </div>
      {power && realm?.era === era && !hover && (
        // the era's power under the pointer: a mouse-only aid, the places'
        // cards say who ruled them for everyone. Over a pin it rides on the
        // pin's own card instead (Rob, 2026-12-08: "tack the power onto the
        // location card ... instead of having two cards showing")
        <div
          aria-hidden
          className="pointer-events-none absolute z-20 w-max max-w-64 rounded-lg border border-rule bg-surface-raised px-3 py-2 shadow-raised"
          style={{
            top: power.y + 16,
            ...(power.flip
              ? { right: `calc(100% - ${power.x - 16}px)` }
              : { left: power.x + 16 }),
          }}
        >
          <p className="flex items-center gap-2 font-reading text-base leading-snug text-ink">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: power.color }}
            />
            {power.name}
          </p>
          {powers[power.name] && (
            <p className="mt-0.5 type-ui-caption text-ink">
              {powers[power.name].when}
            </p>
          )}
          <p className="mt-0.5 type-ui-caption text-ink-muted">
            Its borders{" "}
            {realm.year < 0
              ? `about ${-realm.year} BC`
              : `about AD ${realm.year}`}
            , approximate
            {powers[power.name] && ". Click to read about it."}
          </p>
        </div>
      )}
      {failed && (
        <p className="absolute inset-x-0 top-1/3 z-10 mx-auto max-w-sm rounded-md bg-surface-raised p-4 text-center type-ui-body text-ink-muted shadow-raised">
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
            stops={trip?.stops.filter((st) => st.place === place.id)}
            hovered={place.id === hover}
            held={
              place.id === hover && power && realm?.era === era
                ? {
                    name: power.name,
                    color: power.color,
                    when: powers[power.name]?.when,
                    year:
                      realm.year < 0
                        ? `about ${-realm.year} BC`
                        : `about AD ${realm.year}`,
                  }
                : undefined
            }
            onHover={(on) => setHover(on ? place.id : null)}
            onChoose={() => {
              setHover(null);
              choose(place.id);
            }}
          />,
          el,
          place.id,
        ),
      )}

      {eventHosts.map(({ event, el }) =>
        createPortal(
          <EventPin
            event={event}
            host={el}
            shown={shownEvents.includes(event)}
            chosen={event.id === happening?.id}
            onChoose={() => chooseEvent(event.id)}
            realms={realmsOf?.events[event.id]}
            onPoint={(on) =>
              setPointed((p) => (on ? event.id : p === event.id ? null : p))
            }
          />,
          el,
          `event-${event.id}`,
        ),
      )}

      {/* top left: the way out, the title, and the list */}
      <div className="absolute top-3 left-3 z-30 flex items-center gap-1.5 rounded-full border border-rule bg-surface-raised/95 p-1 shadow-raised backdrop-blur-sm">
        <Link
          href="/"
          aria-label="Leave the Atlas: back to Myrtle"
          className="grid size-9 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
        >
          <X aria-hidden className="size-4.5" />
        </Link>
        <h1 className="pr-1 font-display text-xl leading-none text-ink">
          Atlas
        </h1>
        <button
          type="button"
          onClick={toggleList}
          aria-expanded={listOpen}
          aria-controls="atlas-list"
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-full px-3 type-ui-caption focus-visible:outline-2 focus-visible:outline-focus",
            listOpen
              ? "bg-ink text-page"
              : "border border-rule-strong text-ink hover:bg-surface-sunken",
          )}
        >
          <List aria-hidden className="size-4" />
          {/* Icon only on phones, to leave room for My Journey on the right. */}
          <span className="max-sm:sr-only">Places and journeys</span>
        </button>
        {events.length > 0 && (
          <button
            type="button"
            onClick={toggleWorld}
            aria-pressed={world}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full px-3 type-ui-caption focus-visible:outline-2 focus-visible:outline-focus",
              world
                ? "bg-ink text-page"
                : "border border-rule-strong text-ink hover:bg-surface-sunken",
            )}
          >
            <Globe2 aria-hidden className="size-4" />
            <span className="max-sm:sr-only">Elsewhere in the world</span>
          </button>
        )}
      </div>
      {/* top right: My Journey and its menu (Rob, 2026-12-06) */}
      <div className="absolute top-3 right-3 z-30 flex items-center gap-2">
        <FocusJourneyBadge className="shadow-raised" />
      </div>

      <Slide
        id="atlas-list"
        side="left"
        open={listOpen && (!detail || wideNow())}
        label="Places and journeys"
        onClose={() => setListOpen(false)}
      >
        <p className="mb-(--space-3) type-ui-body text-ink-muted">
          Where the stories happened. Choose a place to see what happened there
          and where to read about it, or follow a journey.
        </p>
        <PlaceList
          places={places}
          journeys={journeys}
          era={era}
          onChoose={choose}
          onJourney={chooseJourney}
        />
      </Slide>

      <Slide
        side="right"
        dodge={!listOpen}
        open={detail}
        label={
          opened?.name ??
          chosen?.name ??
          happening?.title ??
          trip?.title ??
          beat?.title ??
          "Details"
        }
        onClose={closeDetail}
      >
        {opened ? (
          <PowerDetail
            power={opened}
            heading={heading}
            back={
              chosen?.name ?? happening?.title ?? trip?.title ?? beat?.title
            }
            onBack={closePower}
          />
        ) : chosen ? (
          <PlaceDetail
            place={chosen}
            ruled={ruled}
            onPower={powerLink}
            heading={heading}
            back={trip?.title ?? beat?.title}
            onBack={back}
          />
        ) : happening ? (
          <EventDetail
            event={happening}
            heading={heading}
            onPower={powerLink}
          />
        ) : trip ? (
          <JourneyDetail
            journey={trip}
            step={step}
            playing={playing}
            heading={heading}
            ruled={story ?? undefined}
            onPower={powerLink}
            onChoose={choose}
            onStep={userStep}
            onPlay={togglePlay}
          />
        ) : beat ? (
          <MomentDetail
            moment={beat}
            places={places}
            heading={heading}
            ruled={story ?? undefined}
            onPower={powerLink}
            onChoose={choose}
          />
        ) : null}
      </Slide>

      <div
        ref={dock}
        className="absolute inset-x-2 bottom-2 z-20 md:inset-x-3 md:bottom-3"
      >
        {small && (
          <button
            type="button"
            onClick={() => setSmall(false)}
            aria-expanded={false}
            aria-controls="atlas-eras"
            className="inline-flex items-center gap-2 rounded-full border border-rule bg-surface-raised/95 py-1 pr-3 pl-1 type-ui-caption text-ink shadow-raised backdrop-blur-sm hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-focus"
          >
            <EraArt era={era} on={false} />
            <span>{ERAS.find((e) => e.id === era)?.label ?? "All eras"}</span>
            <ChevronUp aria-hidden className="size-4 text-ink-muted" />
            <span className="sr-only">Show the eras</span>
          </button>
        )}
        <div
          id="atlas-eras"
          className={cn("relative mx-auto max-w-6xl", small && "hidden")}
        >
          <button
            type="button"
            onClick={() => setSmall(true)}
            aria-expanded
            aria-controls="atlas-eras"
            className="absolute -top-8 left-1/2 inline-flex h-7 -translate-x-1/2 items-center gap-1 rounded-full border border-rule bg-surface-raised/95 px-2.5 type-ui-caption text-ink-muted shadow-raised backdrop-blur-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
          >
            <ChevronDown aria-hidden className="size-3.5" />
            Hide eras
          </button>
          <AtlasTimeline
            counts={counts}
            era={era}
            onEra={chooseEra}
            moments={moments}
            moment={moment}
            onMoment={chooseMoment}
            onPreview={setPreview}
            journeys={journeys}
            journey={journey}
            onJourney={chooseJourney}
          />
        </div>
      </div>
    </div>
  );
}

const wideNow = () =>
  typeof window !== "undefined" && matchMedia("(min-width: 768px)").matches;

/**
 * A panel that slides out over the map: from the left or right on wide
 * screens, stopping above the timeline; a sheet over the lower map on
 * phones (over the timeline too, until it is closed).
 */
function Slide({
  id,
  side,
  dodge,
  open,
  label,
  onClose,
  children,
}: {
  id?: string;
  side: "left" | "right";
  /** Goes to the left while the mini player is open on the right. */
  dodge?: boolean;
  open: boolean;
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <aside
      id={id}
      aria-label={label}
      hidden={!open}
      className={cn(
        "atlas-slide absolute inset-x-0 bottom-0 z-40 max-h-[55%] overflow-y-auto rounded-t-xl border-t border-rule bg-surface-raised/97 p-(--space-4) pt-(--space-3) shadow-raised backdrop-blur-sm",
        "md:top-[4.25rem] md:bottom-[calc(var(--dock)+1.5rem)] md:z-30 md:max-h-none md:w-[23rem] md:rounded-xl md:border",
        side === "left" ? "md:right-auto md:left-3" : "md:right-3 md:left-auto",
        side === "left" ? "atlas-slide-left" : "atlas-slide-right",
        // the mini player opened on the right: the card goes to the left
        dodge &&
          "md:[html[data-mini-open]_&]:right-auto md:[html[data-mini-open]_&]:left-3",
        // the closed mini player sits under it: the card stops above it
        dodge &&
          cn(
            "md:[html[data-mini-on]:not([data-mini-open])_&]:bottom-[max(calc(var(--dock)+1.5rem),12.5rem)]",
            "md:[html[data-mini-on][data-eras-folded]:not([data-mini-open])_&]:bottom-[max(calc(var(--dock)+1.5rem),6.75rem)]",
          ),
      )}
      data-dodge={dodge || undefined}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={`Close ${label}`}
        className="float-right -mt-1 -mr-2 ml-2 grid size-9 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
      >
        <X aria-hidden className="size-4.5" />
      </button>
      {children}
    </aside>
  );
}

function Pin({
  place,
  label,
  chosen,
  here,
  faded,
  steps,
  stops,
  hovered,
  held,
  onHover,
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
  /** Its stops on the journey shown, for the card. */
  stops?: AtlasJourney["stops"];
  hovered: boolean;
  /** The era's power under the pointer, shown at the foot of its card. */
  held?: { name: string; color: string; when?: string; year: string };
  onHover: (on: boolean) => void;
  onChoose: () => void;
}) {
  /** Where the card opens: below a pin near the top, leftward near the right. */
  const [at, setAt] = useState({ below: false, left: false });
  const show = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    setAt({ below: r.top < 260, left: r.left > innerWidth - 320 });
    onHover(true);
  };
  const eras = [
    ...new Set(
      place.appears.map((a) => ERAS.find((e) => e.id === a.era)?.label),
    ),
  ].filter(Boolean);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onChoose}
        onPointerEnter={(e) =>
          e.pointerType === "mouse" && show(e.currentTarget)
        }
        onPointerLeave={() => onHover(false)}
        onFocus={(e) => show(e.currentTarget)}
        onBlur={() => onHover(false)}
        aria-pressed={chosen}
        className={cn(
          "atlas-pin group flex items-center gap-1.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
          faded && !hovered && "opacity-30",
        )}
        data-confidence={place.at.confidence}
      >
        <span
          aria-hidden
          className={cn(
            "atlas-dot block size-4 shrink-0 rounded-full border-2 border-ink transition-transform",
            chosen || here ? "bg-ink" : "bg-map-land",
            hovered && "scale-125",
          )}
        />
        <span
          className={cn(
            "rounded-sm bg-map-land/85 px-1 font-ui text-xs leading-5 font-semibold whitespace-nowrap text-ink transition-opacity",
            label || chosen || here || hovered ? "opacity-100" : "sr-only",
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
      {hovered && !chosen && (
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute z-10 w-72 rounded-lg border border-rule bg-surface-raised p-3 text-left shadow-raised",
            at.below ? "top-full mt-3" : "bottom-full mb-3",
            at.left ? "right-0" : "-left-2",
          )}
        >
          <div className="flex items-center gap-2.5">
            <Portrait
              id={place.portrait ?? ""}
              alt=""
              size={44}
              variant="bust"
            />
            <div className="min-w-0">
              <p className="type-ui-overline text-ink-muted">
                {CONFIDENCE_LABEL[place.at.confidence]}
              </p>
              <p className="font-reading text-lg leading-tight text-ink">
                {place.name}
              </p>
            </div>
          </div>
          {stops?.length ? (
            <ul className="mt-2 space-y-1">
              {stops.map((st) => (
                <li key={st.ref} className="type-ui-caption text-ink">
                  <span className="text-ink-muted">{st.refLabel}: </span>
                  {st.note}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 line-clamp-3 type-ui-caption text-ink">
              {place.summary}
            </p>
          )}
          <p className="mt-2 type-ui-caption text-ink-muted">
            {place.appears.length > 0
              ? `${place.appears.length} ${place.appears.length === 1 ? "idea" : "ideas"} · ${eras.join(", ")}`
              : "Not in an idea yet"}
          </p>
          {held && (
            <div className="-mx-3 mt-3 -mb-3 rounded-b-lg border-t border-rule bg-surface-sunken px-3 py-2">
              <p className="flex items-center gap-2 type-ui-caption text-ink">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ background: held.color }}
                />
                <span>
                  <span className="text-ink-muted">Within </span>
                  {held.name}
                </span>
              </p>
              <p className="mt-0.5 pl-4.5 type-ui-caption text-ink-muted">
                {held.when ? `${held.when}. ` : ""}Its borders {held.year},
                approximate
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** The pointed-at pin rides above its neighbours, then the chosen one. */
function stack(
  els: Map<string, HTMLElement>,
  hover: string | null,
  focus: string | null,
) {
  for (const [id, el] of els)
    el.style.zIndex = id === hover ? "30" : id === focus ? "20" : "";
}

/** Sets a map marker's place in the stack. */
function raise(el: HTMLElement, z: string) {
  el.style.zIndex = z;
}

/** A world event's pin: a gilt diamond, apart from the places' rings. */
function EventPin({
  event,
  host,
  shown,
  chosen,
  onChoose,
  realms,
  onPoint,
}: {
  event: AtlasWorldEvent;
  /** Its map marker, raised above its neighbours while pointed at, as the places' are. */
  host: HTMLElement;
  shown: boolean;
  chosen: boolean;
  onChoose: () => void;
  /** The powers it names, outlined on the map while it is pointed at. */
  realms?: EventBorders["events"][string];
  /** Pointed at or not: the map outlines its powers meanwhile. */
  onPoint: (on: boolean) => void;
}) {
  const [hovered, setHovered] = useState(false);
  useEffect(() => {
    raise(host, hovered ? "30" : chosen ? "20" : "");
  }, [host, hovered, chosen]);
  /** Where the card opens, as for a place: below near the top, leftward near the right. */
  const [at, setAt] = useState({ below: false, left: false });
  if (!shown) return null;
  const show = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    setAt({ below: r.top < 260, left: r.left > innerWidth - 320 });
    setHovered(true);
    onPoint(true);
  };
  const hide = () => {
    setHovered(false);
    onPoint(false);
  };
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          hide();
          onChoose();
        }}
        onPointerEnter={(e) =>
          e.pointerType === "mouse" && show(e.currentTarget)
        }
        onPointerLeave={hide}
        onFocus={(e) => show(e.currentTarget)}
        onBlur={hide}
        aria-pressed={chosen}
        className="group flex items-center gap-1.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <span
          aria-hidden
          className={cn(
            "block size-3 shrink-0 rotate-45 border-2 border-ink transition-transform",
            hovered && "scale-125",
            chosen ? "bg-ink" : "bg-gilt",
          )}
        />
        {/* the title only when chosen: a world of labels would crowd the story's own, and the hover card names it */}
        <span
          className={cn(
            "rounded-sm bg-map-land/90 px-1 font-ui text-xs leading-5 whitespace-nowrap text-ink italic",
            chosen ? "not-sr-only" : "sr-only",
          )}
        >
          {event.title}
          <span className="sr-only">
            , {event.when}, elsewhere in the world
          </span>
        </span>
      </button>
      {hovered && !chosen && (
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute z-10 w-72 rounded-lg border border-rule bg-surface-raised p-3 text-left shadow-raised",
            at.below ? "top-full mt-3" : "bottom-full mb-3",
            at.left ? "right-0" : "-left-2",
          )}
        >
          <div className="flex items-center gap-2.5">
            {event.image ? (
              <ArtSwap img={event.image}>
                {(pic, paired) => (
                  // eslint-disable-next-line @next/next/no-img-element -- a small, fixed thumbnail
                  <img
                    src={pic.src}
                    alt=""
                    width={44}
                    height={44}
                    loading={paired ? "lazy" : undefined}
                    className="size-11 shrink-0 rounded-md border border-rule object-cover"
                  />
                )}
              </ArtSwap>
            ) : (
              <span className="grid size-11 shrink-0 place-items-center rounded-md border border-rule bg-gilt/15 text-ink-muted">
                <Globe2 className="size-5" strokeWidth={1.75} />
              </span>
            )}
            <div className="min-w-0">
              <p className="type-ui-overline text-ink-muted">
                {event.when} · {event.region}
              </p>
              <p className="font-reading text-lg leading-tight text-ink">
                {event.title}
              </p>
            </div>
          </div>
          <p className="mt-2 line-clamp-3 type-ui-caption text-ink">
            {event.text}
          </p>
          {!!realms?.length && (
            <p className="mt-2 type-ui-caption text-ink">
              Outlined on the map: {realms.map((r) => r.name).join(", ")}{" "}
              <span className="text-ink-muted">(borders approximate)</span>
            </p>
          )}
          <p className="mt-2 type-ui-caption text-ink-muted">
            Elsewhere in the world
            {event.image && (
              <ArtSwap img={event.image}>
                {(pic) => <> · Picture: {pic.credit}</>}
              </ArtSwap>
            )}
          </p>
        </div>
      )}
    </div>
  );
}
