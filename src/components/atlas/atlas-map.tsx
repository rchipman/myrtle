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
import {
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Globe2,
  Layers,
  List,
  MessageSquareText,
  X,
} from "lucide-react";
import { GodMark } from "@/components/myrtle/god-mark";
import Link from "@/components/myrtle/link";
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
import { MapLand, type LandView } from "./map-land";
import {
  SCENE_BANDS,
  SEA_SOUNDS,
  bandOf,
  sceneKind,
  seaKind,
} from "@/lib/scene-kind";
import { useSceneLook } from "@/lib/scene-look";
import type {
  AtlasDetails,
  AtlasJourney,
  AtlasMoment,
  AtlasPlaceLite,
  AtlasPower,
  AtlasWorldEvent,
  AtlasWorldEventLite,
  Landscape,
} from "./types";
import { CONFIDENCE_LABEL } from "./types";
import { fullEvent, fullPlace, loadDetails } from "./load-details";
import { Portrait } from "@/components/myrtle/portrait";
import { FocusJourneyBadge } from "@/components/shell/journey-badge";
import { FilterPill } from "@/components/myrtle/filter-pill";
import { EventMark, EVENT_MARK_PX } from "@/components/myrtle/event-type-icon";
import { EVENT_TYPE_LABEL, type EventType } from "@/lib/event-types";
import {
  ALL_LAYERS,
  ShowPanel,
  storedLayers,
  storeLayers,
  type AtlasLayers,
} from "./show-panel";
import { cn } from "@/lib/cn";
import {
  MINI_ERA,
  MINI_PLACES,
  MINI_POP,
  MINI_SCENE,
  type MiniPop,
  type MiniScene,
} from "@/lib/mini-reader";
import { ERA_YEARS, ERAS, type EraId } from "@/lib/story";
import { useTimeSpent } from "@/lib/progress/hooks";
import { recordOpen } from "@/lib/progress/store";
import {
  BORDER_YEARS,
  EVENT_BORDERS_URL,
  bordersUrl,
  type EventBorders,
  rulersAt,
  type BorderFeature,
} from "@/lib/borders";
import { PANEL_FLOATING } from "@/lib/ui";
import { CloseButton } from "@/components/myrtle/close-button";
import { creditLine } from "@/lib/credit";
import { mediaUrl } from "@/lib/media";

type Pinned = AtlasPlaceLite & { at: NonNullable<AtlasPlaceLite["at"]> };
/** Anything framed on the map: a place's pin or a world event's. */
type Spot = { at: { lat: number; lon: number } };
/** A pin's dot, by its size (docs/plans/atlas-pins.md): three steps. */
const DOT = { 1: 12, 2: 16, 3: 20 } as const;
/**
 * A pin's least tap area, the WCAG 2.2 target size (2.5.8): the button pads
 * its dot out to this, so the dot looks the same and stays where it was.
 */
const PIN_TAP = 24;
/** The zoom at which the smallest pins come back. */
const SMALL_PINS_FROM = 6;

const spotOf = (e: AtlasWorldEventLite): Spot => ({
  at: { lat: e.lat, lon: e.lon },
});

/** How near (px) two event marks may stand before they gather under one. */
const HUDDLE_PX = 36;
/** Whether a group of events stands at more than one spot. */
const spread = (g?: AtlasWorldEventLite[]) =>
  !!g && g.some((e) => e.lat !== g[0].lat || e.lon !== g[0].lon);

/** World events inside an era's years (all of them with no era chosen). */
function eventsIn(events: AtlasWorldEventLite[], era: EraId | null) {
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
  sketches,
}: {
  /** The places without their cards' longer data (see loadDetails). */
  places: AtlasPlaceLite[];
  journeys: AtlasJourney[];
  moments: AtlasMoment[];
  /** Elsewhere in the world (content/world-events.json), likewise. */
  events: AtlasWorldEventLite[];
  /** The powers' cards, by Cliopatria name (content/powers.json). */
  powers: Record<string, AtlasPower>;
  /** The place sketches there are to show, by kind (lib/atlas.ts). */
  sketches: Record<string, string>;
}) {
  // The cards' longer data comes after the map has started (speed pass,
  // 2026-12-11), when the page is idle, or at once if a card is opened first
  // (see below). Only the cards read it; the map itself never waits for it.
  const [details, setDetails] = useState<AtlasDetails | null>(null);
  const wantDetails = useCallback(() => {
    loadDetails().then(setDetails, () => {});
  }, []);
  useEffect(() => {
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(wantDetails, { timeout: 2500 });
      return () => cancelIdleCallback(id);
    }
    const t = setTimeout(wantDetails, 1200);
    return () => clearTimeout(t);
  }, [wantDetails]);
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
  const [boxEl, setBoxEl] = useState<HTMLDivElement | null>(null);
  const map = useRef<MlMap | null>(null);
  /** Each marker's own element (MapLibre places it, not React), by place. */
  const pinEls = useRef(new Map<string, HTMLElement>());
  const [hosts, setHosts] = useState<{ place: Pinned; el: HTMLElement }[]>([]);
  const [eventHosts, setEventHosts] = useState<
    { event: AtlasWorldEventLite; el: HTMLElement }[]
  >([]);
  /** "Elsewhere in the world" on (`?world=1`), and the event chosen. */
  const [world, setWorld] = useState(false);
  /** The pin layers shown (the Show panel), kept on this device. */
  const [layers, setLayers] = useState<AtlasLayers>(ALL_LAYERS);
  const [showOpen, setShowOpen] = useState(false);
  const [eventId, setEventId] = useState<string | null>(null);
  const [shown, setShown] = useState<Set<string>>(new Set());
  /** Whether the map is zoomed in far enough for the smallest pins. */
  const [smallOn, setSmallOn] = useState(false);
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
    () => new Map(places.map((p) => [p.id, new Set(p.eras)])),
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
  const cover = useRef({
    list: false,
    detail: false,
    dock: 96,
    /** Watch mode: the panels are gone, the letterbox and verse cover instead. */
    watch: false,
    /** The paper scene along the foot of the map. */
    scene: false,
    /** The Show panel: down the left, or a sheet on a phone. */
    show: false,
  });
  const padding = useCallback(() => {
    const c = cover.current;
    // the dock grows when an era opens its own timeline: measure it now
    if (dock.current) c.dock = dock.current.offsetHeight;
    // the scene's painted land along the foot hides what is under it: the
    // places shown sit in the open map above it, centred there (Rob,
    // 2026-12-08: "the center should be the central point from the
    // locations that are relevant to the text")
    const land = c.scene ? Math.round(innerHeight * 0.28) : 0;
    if (c.watch) {
      // under the verse hanging from the top bar, over the bottom bar
      const verse = document.querySelector(".atlas-cinema-line");
      const top = verse
        ? verse.getBoundingClientRect().bottom + 32
        : innerHeight * 0.09 + 120;
      const side = wide() ? 64 : 24;
      return {
        top: Math.round(top),
        bottom: Math.round(innerHeight * 0.09) + Math.max(land, 24),
        left: side,
        right: side,
      };
    }
    // the Show panel: down the left on a wide screen, a sheet on a phone
    return wide()
      ? {
          top: 80,
          bottom: Math.max(c.dock + 40, land),
          left: c.list ? 400 : c.show ? 360 : 48,
          right: c.detail ? 440 : 64,
        }
      : {
          top: 80,
          bottom:
            c.detail || c.list || c.show
              ? Math.round(innerHeight * 0.55)
              : c.dock + 24,
          left: 24,
          right: 24,
        };
  }, []);

  const choose = useCallback(
    /** `maxZoom`: no closer than this (following a reading, the region stays in view). */
    (id: string | null, maxZoom = 15) => {
      setFocus(id);
      if (id) recordOpen("atlas", id);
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
        // in close, never back out from nearer (Rob, 2026-12-08: "when i
        // click a pin on the map, lets raise it to the medallion and zoom in")
        zoom: Math.min(Math.max(zoomFor(p), 7, m.getZoom()), maxZoom),
        padding: padding(),
      };
      if (reduceMotion()) m.jumpTo(to);
      else m.flyTo({ ...to, speed: 1.4 });
    },
    [pinned, zoomFor, padding],
  );

  /** Frames a set of places (all of them when empty). `drift`: the
   * reading's slow wander (below) will play over the frame, so leave room
   * for it and the medallions (Rob, 2026-12-08: "make sure there is enough
   * margin for the parallax effect not to lose the medallions"). */
  const frame = useCallback(
    (set: Spot[], jump = false, drift = false) =>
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
              padding: fitPadding(
                m,
                drift
                  ? roomToDrift(m, padding())
                  : { ...padding(), right: padding().right + 72 },
              ),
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
  /** The places the verse being read names: drawn as medallions, above the
   * rest, while the mini player is up (Rob, 2026-12-08: "expand it to the
   * medallion so its clear, since there is a lot on the map"). */
  const [named, setNamed] = useState<string[]>([]);
  /** More than one of them: the drift keeps to the frame (below). */
  const several = useRef(false);
  const followReading = useEffectEvent((e: Event) => {
    const ids = (e as CustomEvent<string[]>).detail;
    const shown = ids.filter((id) => pinned.some((p) => p.id === id));
    setNamed(shown);
    several.current = shown.length > 1;
    const fresh = ids.filter((id) => !lastRead.current.includes(id));
    lastRead.current = ids;
    const to = fresh.findLast((id) => pinned.some((p) => p.id === id));
    if (!to) return;
    followedTo.current = to;
    choose(to, 7.5);
    // a verse naming several (Joppa and Tarshish): all of them in view, as
    // the chapter's small map shows them (Rob, 2026-12-08: "i would assume
    // they would be the same")
    const all = pinned.filter((p) => ids.includes(p.id));
    if (all.length > 1) frame(all, false, true);
  });
  useEffect(() => {
    const on = (e: Event) => followReading(e);
    window.addEventListener(MINI_PLACES, on);
    return () => window.removeEventListener(MINI_PLACES, on);
  }, []);

  // the scene around the reading (lib/mini-reader.ts, MINI_SCENE): its
  // weather over the map, and while the place stays the same, a slow drift
  const [scene, setScene] = useState<MiniScene>({ on: false, clip: null });
  // what of it shows (the waves menu: weather, scenes)
  const look = useSceneLook();
  useEffect(() => {
    const on = (e: Event) => setScene((e as CustomEvent<MiniScene>).detail);
    window.addEventListener(MINI_SCENE, on);
    return () => window.removeEventListener(MINI_SCENE, on);
  }, []);
  // watch mode: everything else fades away, the map plays under letterbox
  // bars, and the verse read runs along the top as a subtitle, with the one
  // speaking beside it (Rob, 2026-12-08: "a hide everything option on the
  // atlas, and have a subtitles like verse at the top ... very cinematic").
  // Only while the reading plays: a pause brings everything back.
  const [cinema, setCinema] = useState(false);
  const watching = cinema && scene.on;
  useTimeSpent("watch", watching);
  useEffect(() => {
    if (!watching) return;
    const html = document.documentElement;
    html.dataset.atlasCinema = "";
    const key = (e: KeyboardEvent) => e.key === "Escape" && setCinema(false);
    window.addEventListener("keydown", key);
    return () => {
      delete html.dataset.atlasCinema;
      window.removeEventListener("keydown", key);
    };
  }, [watching]);
  // Watching, the camera is the reading's: no dragging, scrolling or
  // pinching the map, but hover still opens a place (Rob, 2026-12-13).
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const hands = [
      m.dragPan,
      m.scrollZoom,
      m.boxZoom,
      m.doubleClickZoom,
      m.touchZoomRotate,
      m.keyboard,
    ];
    if (!watching) return;
    hands.forEach((h) => h.disable());
    return () => {
      hands.forEach((h) => h.enable());
      m.touchZoomRotate.disableRotation();
    };
  }, [watching]);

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
      // a journey chosen shows even if the reader had journeys switched off
      if (j)
        setLayers((l) => {
          if (l.journeys) return l;
          const next = { ...l, journeys: true };
          storeLayers(next);
          return next;
        });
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
          padding: fitPadding(m, padding()),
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
            padding: fitPadding(m, {
              ...padding(),
              right: padding().right + 72,
            }),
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

  // The Show panel's map-drawn layers: the journey's line, the powers'
  // outlines and names.
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    const set = (id: string, on: boolean) => {
      const see = on ? "visible" : "none";
      // only on a change: setting it again would fire styledata again
      if (
        m.getLayer(id) &&
        (m.getLayoutProperty(id, "visibility") ?? "visible") !== see
      )
        m.setLayoutProperty(id, "visibility", see);
    };
    const apply = () => {
      set("route", layers.journeys);
      for (const id of [
        "empires",
        "empire-lines",
        "empire-names",
        "realms",
        "realm-lines",
      ])
        set(id, layers.powers);
    };
    apply();
    // a theme change swaps the style, which draws every layer again
    m.on("styledata", apply);
    return () => {
      m.off("styledata", apply);
    };
  }, [ready, layers.journeys, layers.powers]);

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
      .filter(
        (p) =>
          (lit(p.id) || p.id === focus) &&
          (smallOn || p.size > 1 || p.id === focus || stepsOf.has(p.id)),
      )
      .sort(
        (a, b) =>
          Number(b.id === focus) - Number(a.id === focus) ||
          Number(b.id === current) - Number(a.id === current) ||
          b.size - a.size ||
          b.eras.length - a.eras.length,
      );
    // every bright dot is taken first, so no label covers another place's
    // pin (a faded one may sit under a label)
    const taken = order.map((p) => {
      const { x, y } = m.project([p.at.lon, p.at.lat]);
      const h = DOT[p.size] / 2 + 1;
      return { id: p.id, x1: x - h, y1: y - h, x2: x + h, y2: y + h };
    });
    const next = new Set<string>();
    for (const p of order) {
      const { x, y } = m.project([p.at.lon, p.at.lat]);
      const w = p.name.length * 7 + 16;
      const h = DOT[p.size] / 2;
      const r = { x1: x + h, y1: y - 9, x2: x + h + w, y2: y + 9 };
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
  }, [pinned, focus, current, lit, smallOn, stepsOf]);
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
        const d = DOT[place.size];
        markers.push(
          new ml.Marker({
            element: el,
            anchor: "left",
            // the pin's left edge: half its 24 px tap area left of the dot's
            // centre (the button pads the dot out to 24 px; WCAG 2.5.8)
            offset: [n * d - PIN_TAP / 2, 0],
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
            new ml.Marker({
              element: el,
              anchor: "left",
              // half the md EventMark (30 px), so its centre is the spot
              offset: [-EVENT_MARK_PX.md / 2, 0],
            })
              .setLngLat([event.lon, event.lat])
              .addTo(m),
          );
          return { event, el };
        }),
      );
      for (const { place, el } of made) pinEls.current.set(place.id, el);
      // MapLibre makes each marker's box a focusable "Map marker"; the pin
      // inside is the real button, so keyboard users would stop twice and
      // hear a control nested in a control (WCAG 4.1.2).
      for (const mk of markers) {
        const box = mk.getElement();
        box.removeAttribute("tabindex");
        box.removeAttribute("role");
        box.removeAttribute("aria-label");
      }
      m.on("move", () => labelsRef.current());
      const small = () => setSmallOn(m.getZoom() >= SMALL_PINS_FROM);
      m.on("zoom", small);
      m.on("load", () => {
        setReady(true);
        small();
        labelsRef.current();
        // the credit starts folded: the (i) opens it
        box.current
          ?.querySelector(".maplibregl-compact-show")
          ?.classList.remove("maplibregl-compact-show");
      });

      const q = new URLSearchParams(location.search);
      // the reader's own layers, kept on this device; a link's world=1
      // turns Elsewhere on whatever they last chose
      let kept = storedLayers();
      // a link to a journey, or to an event of a kind switched off, shows
      // it whatever the reader last switched off
      const asked = events.find((x) => x.id === q.get("event"));
      if (asked && kept.hidden.includes(asked.type))
        kept = { ...kept, hidden: kept.hidden.filter((k) => k !== asked.type) };
      if (q.get("journey") && !kept.journeys)
        kept = { ...kept, journeys: true };
      storeLayers(kept);
      setLayers(kept);
      const worldOn = q.get("world") === "1" || kept.world;
      if (kept.world && !q.get("world")) {
        setWorld(true);
        const url = new URL(location.href);
        url.searchParams.set("world", "1");
        history.replaceState(history.state, "", url);
      }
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
            ...(worldOn ? eventsIn(events, known.id).map(spotOf) : []),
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
  // the paper scene at the foot of the map (map-land.tsx): the sea while the
  // sea is heard, else the land of the place the reading is at, with its
  // sketch: a settlement by its size, in its region's look, a Levant town
  // turned Greco-Roman from the time of Jesus
  const atSea = SEA_SOUNDS.has(scene.clip ?? "");
  const kindOf = (place: AtlasPlaceLite | null) => sceneKind(place, era);
  const landView: LandView | null =
    // a room, or a day of creation (data/atlas/interiors.json): its scene
    scene.on && look.scenes && scene.room
      ? { land: "plain", band: scene.room }
      : // a chapter naming no place (Genesis 1) has no scene below it (Rob,
        // 2026-12-08: "probably no vingette at first")
        !scene.on ||
          !look.scenes ||
          scene.placeless ||
          scene.dark ||
          (!atSea && !chosen)
        ? null
        : (() => {
            const ground: Landscape = atSea ? "sea" : (chosen?.land ?? "hills");
            const kind = atSea ? seaKind(scene.clip) : kindOf(chosen);
            return {
              land: ground,
              sketch: sketches[kind],
              name: chosen?.name,
              // the place's own of the three paintings, steady per place
              band: SCENE_BANDS.has(kind)
                ? bandOf(kind, chosen?.id ?? "sea")
                : undefined,
            };
          })();
  // what covers the map changes (Watch mode in or out, the scene up or
  // down): the places shown, the verse's own medallions, centred again in
  // what is left open
  const sceneUp = landView != null;
  const reframe = useEffectEvent(() => {
    const ids = new Set(named);
    if (focus) ids.add(focus);
    const set = pinned.filter((p) => ids.has(p.id));
    // the wander goes on while the reading plays
    if (set.length) frame(set, false, scene.on);
  });
  // a chapter naming no place (Genesis 1): the Bible's lands as a whole,
  // Egypt to Mesopotamia, the drift going on over them (Rob, 2026-12-08:
  // "we will have to remove the atlas or something since we dont have
  // places - i guess just the general area of the middle east"). After the
  // era's own framing (readEra), and again as Watch mode comes and goes.
  const placeless = scene.on && !!scene.placeless;
  // before light is made (Genesis 1:1-2) the map lies dark
  const dark = scene.on && !!scene.dark;
  useEffect(() => {
    const html = document.documentElement;
    if (dark) html.dataset.atlasDark = "";
    else delete html.dataset.atlasDark;
    return () => {
      delete html.dataset.atlasDark;
    };
  }, [dark]);
  const toLands = useEffectEvent(() => {
    const m = map.current;
    if (!m) return;
    setFocus(null);
    m.fitBounds(LANDS, {
      padding: fitPadding(m, roomToDrift(m, padding())),
      duration: reduceMotion() ? 0 : 1600,
    });
  });
  useEffect(() => {
    if (!placeless) return;
    const t = setTimeout(() => toLands(), watching ? 1000 : 400);
    return () => clearTimeout(t);
  }, [placeless, watching]);
  useEffect(() => {
    const c = cover.current;
    if (c.watch === watching && c.scene === sceneUp) return;
    c.watch = watching;
    c.scene = sceneUp;
    // after the verse has come down, so its foot can be measured
    const t = setTimeout(() => reframe(), watching ? 950 : 0);
    return () => clearTimeout(t);
  }, [watching, sceneUp]);
  // the reading staying in one place: the map wanders slowly around it,
  // never far, and comes back (Rob, 2026-12-08: "should kinda meander
  // around a centeral point (the medallion) so it doesnt just pan out")
  const hereLon = chosen?.at?.lon ?? (placeless ? LANDS_MID[0] : undefined);
  const hereLat = chosen?.at?.lat ?? (placeless ? LANDS_MID[1] : undefined);
  useEffect(() => {
    const m = map.current;
    if (!scene.on || hereLon == null || hereLat == null || !m) return;
    if (reduceMotion()) return;
    let stop = false;
    let t: ReturnType<typeof setTimeout>;
    // a hand on the map ends it, as any move of the reader's does
    const mine = (e: { originalEvent?: unknown }) => {
      if (e.originalEvent) stop = true;
    };
    m.on("movestart", mine);
    const LEG = 20000;
    // DRIFT (top of file): the reach of each leg, which roomToDrift leaves
    let k = 0;
    let base = 0;
    let mid = m.getCenter();
    const leg = () => {
      if (stop) return;
      // a loose loop of six legs, a little wider than tall, about where the
      // flight there came to rest (the place, or the places named together)
      const a = (k * Math.PI) / 3;
      m.easeTo({
        center: mid,
        offset: [Math.cos(a) * DRIFT.x, Math.sin(a) * DRIFT.y],
        // several places framed together: never in past the frame, or
        // they drift off the edges
        zoom: several.current
          ? base - 0.1 + Math.sin(a) * 0.1
          : base + 0.25 + Math.sin(a) * 0.15,
        duration: LEG,
        easing: (x) => 0.5 - Math.cos(Math.PI * x) / 2,
      });
      k++;
      t = setTimeout(leg, LEG);
    };
    // after the flight there
    t = setTimeout(() => {
      base = m.getZoom();
      mid = m.getCenter();
      leg();
    }, 9000);
    return () => {
      stop = true;
      clearTimeout(t);
      m.off("movestart", mine);
    };
  }, [scene.on, hereLon, hereLat, padding]);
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
      text: `${chosen.name} lay within its borders, ${year}.${card?.when ? ` The empire: ${card.when}.` : ""}`,
    };
    window.dispatchEvent(new CustomEvent(MINI_POP, { detail }));
  }, [chosen, ruledKey, ruledYear, powers]);

  const eraEvents = useMemo(
    () => (world ? eventsIn(events, era) : []),
    [world, events, era],
  );
  /** Each kind's events in the era, for the Show panel's counts. */
  const kindCounts = useMemo(() => {
    const n: Partial<Record<EventType, number>> = {};
    for (const e of eventsIn(events, era)) n[e.type] = (n[e.type] ?? 0) + 1;
    return n;
  }, [events, era]);
  const shownEvents = useMemo(
    () =>
      layers.hidden.length
        ? eraEvents.filter((e) => !layers.hidden.includes(e.type))
        : eraEvents,
    [eraEvents, layers.hidden],
  );
  const happening = chosen
    ? null
    : (shownEvents.find((e) => e.id === eventId) ?? null);
  const openId = happening?.id;
  /**
   * Marks that would overlap on screen gather under one, which shows their
   * count (design review, atlas-event-icons): the ids gathered under a
   * lead, and each lead's group. Regrouped when the map settles; the open
   * event always stands alone.
   */
  const [huddles, setHuddles] = useState<{
    under: Set<string>;
    groups: Map<string, AtlasWorldEventLite[]>;
  }>(() => ({ under: new Set(), groups: new Map() }));
  useEffect(() => {
    const m = map.current;
    if (!m || !ready || !world) return;
    const regroup = () => {
      const pts = shownEvents.map((e) => ({ e, p: m.project([e.lon, e.lat]) }));
      const under = new Set<string>();
      const groups = new Map<string, AtlasWorldEventLite[]>();
      const taken = (id: string) => under.has(id) || groups.has(id);
      for (const a of pts) {
        if (taken(a.e.id)) continue;
        const g = [a.e];
        groups.set(a.e.id, g);
        if (a.e.id === openId) continue;
        for (const b of pts)
          if (
            !taken(b.e.id) &&
            b.e.id !== openId &&
            Math.hypot(a.p.x - b.p.x, a.p.y - b.p.y) < HUDDLE_PX
          ) {
            g.push(b.e);
            under.add(b.e.id);
          }
      }
      setHuddles({ under, groups });
    };
    regroup();
    m.on("moveend", regroup);
    return () => {
      m.off("moveend", regroup);
    };
  }, [ready, world, shownEvents, openId]);
  const opened = powerName ? (powers[powerName] ?? null) : null;
  const detail = Boolean(opened || chosen || trip || beat || happening);
  // a card opened before the page went idle fetches its data straight away
  useEffect(() => {
    if (chosen || happening) wantDetails();
  }, [chosen, happening, wantDetails]);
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
    stack(pinEls.current, hover, focus, named);
  }, [hosts, hover, focus, named]);

  /** Elsewhere in the world on or off: frames the era with its events. */
  const turnWorld = (on: boolean) => {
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
    if (!listOpen) openShow(false);
    setListOpen(!listOpen);
  };
  const openShow = (on: boolean) => {
    setShowOpen(on);
    if (on) {
      setListOpen(false);
      if (!wide() && detail) closeDetail();
    }
  };
  // a phone has room for one sheet: a place, event or power opened from
  // the map stands in for the Show sheet until it closes
  const showing = showOpen && !listOpen && (!detail || wideNow());
  useEffect(() => {
    cover.current.show = showing;
  }, [showing]);
  const tidied =
    !layers.places ||
    !layers.journeys ||
    !layers.powers ||
    (world && layers.hidden.some((k) => kindCounts[k]));
  /** A switch in the Show panel: kept on this device. */
  const changeLayers = (next: AtlasLayers) => {
    if (next.world !== world) turnWorld(next.world);
    // a journey hidden closes the one open
    if (!next.journeys && trip) closeDetail();
    // the open event closes if its kind is hidden
    const open = eventId && events.find((e) => e.id === eventId);
    if (open && next.hidden.includes(open.type)) closeDetail();
    setLayers(next);
    storeLayers(next);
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
          ref={(el) => {
            box.current = el;
            setBoxEl(el);
          }}
          className="size-full"
          role="region"
          aria-label="Map of the places in the books so far"
        />
        {/* inside the map's own layer, which isolates its stacking, so the
            scene can lie over the pins while a pointed-at pin's card still
            comes above it (globals.css, .atlas-sketches) */}
        {boxEl &&
          createPortal(
            <>
              <MapScene clip={scene.on && look.weather ? scene.clip : null} />
              <MapLand view={landView} />
            </>,
            boxEl,
          )}
      </div>
      {power && realm?.era === era && !hover && (
        // the era's power under the pointer: a mouse-only aid, the places'
        // cards say who ruled them for everyone. Over a pin it rides on the
        // pin's own card instead (Rob, 2026-12-08: "tack the power onto the
        // location card ... instead of having two cards showing")
        <div
          aria-hidden
          className={cn(
            PANEL_FLOATING,
            "pointer-events-none absolute z-20 w-max max-w-64 px-3 py-2",
          )}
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
          {powers[power.name]?.when && (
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
            // while listening, the few left on the map all keep their names
            // (Rob, 2026-12-08: Nineveh "is on there but its not clear what
            // it is because there is no label")
            label={shown.has(place.id) || !!scene.places?.includes(place.id)}
            chosen={place.id === focus}
            here={place.id === current}
            faded={
              !lit(place.id) &&
              place.id !== focus &&
              !scene.places?.includes(place.id)
            }
            // and none of the places either: there are none yet (Rob,
            // 2026-12-08: "the map pins look odd")
            away={
              (scene.on && !!scene.placeless) ||
              (!!scene.places?.length &&
                !scene.places.includes(place.id) &&
                place.id !== focus)
            }
            steps={stepsOf.get(place.id)}
            // the smallest pins step back until the map is zoomed in, unless
            // the story, the reading or the reader points at them
            // so do all of them while Bible places are switched off
            tucked={
              ((place.size === 1 && !smallOn) || !layers.places) &&
              place.id !== focus &&
              place.id !== current &&
              !stepsOf.has(place.id) &&
              !named.includes(place.id) &&
              !scene.places?.includes(place.id)
            }
            stops={trip?.stops.filter((st) => st.place === place.id)}
            hovered={place.id === hover}
            // the chosen place too: a pin clicked rises to its medallion,
            // as the reading's places do (Rob, 2026-12-08)
            named={named.includes(place.id)}
            medal={
              named.includes(place.id) || place.id === focus
                ? (place.portrait ?? sketches[kindOf(place)])
                : undefined
            }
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
            image={details?.events[event.id]?.image}
            host={el}
            shown={shownEvents.includes(event) && !huddles.under.has(event.id)}
            count={huddles.groups.get(event.id)?.length}
            zooms={spread(huddles.groups.get(event.id))}
            chosen={event.id === happening?.id}
            onChoose={() => {
              const g = huddles.groups.get(event.id);
              // a group over several spots opens closer, to part them
              if (g && spread(g)) frame(g.map(spotOf));
              else chooseEvent(event.id);
            }}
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
      <div className="cinema-hide absolute top-3 left-3 z-30 flex items-center gap-1.5 rounded-full border border-rule bg-surface-raised/95 p-1 shadow-raised backdrop-blur-sm">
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
        <FilterPill
          on={listOpen}
          onClick={toggleList}
          aria-expanded={listOpen}
          aria-controls="atlas-list"
        >
          <List aria-hidden className="size-4" />
          {/* Icon only on phones, to leave room for My Journey on the right. */}
          <span className="max-sm:sr-only">Places and journeys</span>
        </FilterPill>
        <FilterPill
          on={showOpen}
          onClick={() => openShow(!showOpen)}
          aria-expanded={showOpen}
          aria-controls="atlas-show"
        >
          <Layers aria-hidden className="size-4" />
          Show
          {/* a tidied map says so: a dot while any layer is hidden */}
          {tidied && (
            <span
              className={cn(
                "-mr-0.5 size-1.5 rounded-full",
                showOpen ? "bg-page" : "bg-ink",
              )}
            >
              <span className="sr-only">: some pins hidden</span>
            </span>
          )}
        </FilterPill>
        {scene.on && (
          <button
            type="button"
            onClick={() => setCinema(true)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-rule-strong px-3 type-ui-caption text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-focus"
          >
            <Clapperboard aria-hidden className="size-4" />
            <span className="max-sm:sr-only">Watch</span>
            <span className="sr-only">
              : hide everything but the map and the words
            </span>
          </button>
        )}
      </div>
      <ShowPanel
        open={showing}
        layers={{ ...layers, world }}
        counts={{
          places: era ? (counts.get(era) ?? 0) : pinned.length,
          journeys: journeys.filter((j) => !era || j.era === era).length,
          events: eventsIn(events, era).length,
        }}
        kindCounts={kindCounts}
        onChange={changeLayers}
        onClose={() => openShow(false)}
        className="cinema-hide"
      />
      {/* top right: My Journey and its menu (Rob, 2026-12-06) */}
      <div className="cinema-hide absolute top-3 right-3 z-30 flex items-center gap-2">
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
            place={fullPlace(chosen, details)}
            ruled={ruled}
            onPower={powerLink}
            heading={heading}
            back={trip?.title ?? beat?.title}
            onBack={back}
          />
        ) : happening ? (
          <EventDetail
            event={fullEvent(happening, details)}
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

      {watching && <Cinema scene={scene} onLeave={() => setCinema(false)} />}

      <div
        ref={dock}
        className="cinema-hide absolute inset-x-2 bottom-2 z-20 md:inset-x-3 md:bottom-3"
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

/** The weather of the scene being read, over the map (globals.css). */
function MapScene({ clip }: { clip: string | null }) {
  return (
    <div
      aria-hidden
      className="atlas-scene pointer-events-none absolute inset-0"
    >
      {["storm", "underwater", "waves", "crowd"].map((k) => (
        <div
          key={k}
          className={`atlas-scene-${k}`}
          data-on={clip === k || undefined}
        />
      ))}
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
        "atlas-slide cinema-hide absolute inset-x-0 bottom-0 z-40 max-h-[55%] overflow-y-auto rounded-t-xl border-t border-rule bg-surface-raised/97 p-(--space-4) pt-(--space-3) shadow-raised backdrop-blur-sm",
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
      <CloseButton
        label={`Close ${label}`}
        onClick={onClose}
        className="float-right -mt-1 -mr-2 ml-2"
      />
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
  away,
  steps,
  tucked,
  stops,
  hovered,
  named,
  medal,
  held,
  onHover,
  onChoose,
}: {
  place: Pinned;
  /** Named by the verse being read: a medallion, with its name. */
  named: boolean;
  /** The medallion's portrait: the place's own, or its kind's sketch. */
  medal?: string;
  label: boolean;
  chosen: boolean;
  /** The journey's current stop. */
  here: boolean;
  faded: boolean;
  /** Not in the chapter read aloud: faint while it is followed, still there
   * to point at (Rob, 2026-12-08: "keep the other dots maybe but fade them
   * out? incase the user wants to hover over them"); of the era only, the
   * rest off the map ("other dots for the era"). */
  away: boolean;
  /** A small pin while the map is zoomed out: hidden, like `away`. */
  tucked: boolean;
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
  const gone = (away && faded) || tucked;
  const show = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    setAt({ below: r.top < 260, left: r.left > innerWidth - 320 });
    onHover(true);
  };
  const eras = [
    ...new Set(place.eras.map((era) => ERAS.find((e) => e.id === era)?.label)),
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
        tabIndex={gone ? -1 : undefined}
        aria-hidden={gone || undefined}
        className={cn(
          "atlas-pin group flex items-center gap-1.5 rounded-full p-[calc((24px-var(--dot))/2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
          "transition-opacity duration-500",
          faded && !hovered && !named && !chosen && "opacity-30",
          away && !hovered && "opacity-20",
          gone && "pointer-events-none opacity-0",
        )}
        data-confidence={place.at.confidence}
        data-size={place.size}
        style={{ "--dot": `${DOT[place.size]}px` } as React.CSSProperties}
        data-named={named || undefined}
        data-away={away || undefined}
      >
        {(named || chosen) && medal && (
          <span aria-hidden className="atlas-medal">
            <Portrait id={medal} alt="" size={56} variant="medallion" />
          </span>
        )}
        <span
          aria-hidden
          className={cn(
            "atlas-dot block size-(--dot) shrink-0 rounded-full border-ink transition-transform",
            place.size === 1 ? "border-[1.5px]" : "border-2",
            chosen || here ? "bg-ink" : "bg-map-land",
            hovered && "scale-125",
          )}
        />
        <span
          className={cn(
            "atlas-name rounded-sm bg-map-land/85 px-1 font-ui text-xs leading-5 font-semibold whitespace-nowrap text-ink transition-opacity",
            label || chosen || here || hovered || named
              ? "opacity-100"
              : "sr-only",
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
            cn(
              PANEL_FLOATING,
              "pointer-events-none absolute z-10 w-72 p-3 text-left",
            ),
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
              <p className="type-ui-label-s text-ink-muted">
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
            {place.eras.length > 0
              ? `${place.eras.length} ${place.eras.length === 1 ? "idea" : "ideas"} · ${eras.join(", ")}`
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
  named: string[],
) {
  for (const [id, el] of els)
    el.style.zIndex =
      id === hover
        ? "40"
        : named.includes(id)
          ? "30"
          : id === focus
            ? "20"
            : "";
}

/** Sets a map marker's place in the stack. */
function raise(el: HTMLElement, z: string) {
  el.style.zIndex = z;
}

/** A world event's pin: its type's mark (EventMark), apart from the places' rings. */
function EventPin({
  event,
  host,
  shown,
  count,
  zooms,
  chosen,
  onChoose,
  realms,
  onPoint,
  image,
}: {
  event: AtlasWorldEventLite;
  /** Its picture, for the hover card, once the cards' data has loaded. */
  image?: AtlasWorldEvent["image"];
  /** Its map marker, raised above its neighbours while pointed at, as the places' are. */
  host: HTMLElement;
  shown: boolean;
  /** How many shown events it stands for (those near it gather under it): a badge when more than one. */
  count?: number;
  /** Its group stands at several spots: choosing it shows them closer. */
  zooms?: boolean;
  chosen: boolean;
  onChoose: () => void;
  /** The powers it names, outlined on the map while it is pointed at. */
  realms?: EventBorders["events"][string];
  /** Pointed at or not: the map outlines its powers meanwhile. */
  onPoint: (on: boolean) => void;
}) {
  const [hovered, setHovered] = useState(false);
  useEffect(() => {
    // a mark with a count rides above single ones, so no number is hidden
    raise(host, hovered ? "30" : chosen ? "20" : (count ?? 0) > 1 ? "10" : "");
  }, [host, hovered, chosen, count]);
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
        <EventMark
          type={event.type}
          bible={event.bible}
          chosen={chosen}
          count={count}
          size="md"
          className={cn(
            "transition-transform motion-reduce:transition-none",
            hovered && "scale-125",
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
            , {EVENT_TYPE_LABEL[event.type]}, {event.when}, elsewhere in the
            world
            {zooms &&
              count &&
              `, and ${count - 1} more near it: shows them closer`}
          </span>
        </span>
      </button>
      {hovered && !chosen && (
        <div
          aria-hidden
          className={cn(
            cn(
              PANEL_FLOATING,
              "pointer-events-none absolute z-10 w-72 p-3 text-left",
            ),
            at.below ? "top-full mt-3" : "bottom-full mb-3",
            at.left ? "right-0" : "-left-2",
          )}
        >
          <div className="flex items-center gap-2.5">
            {image ? (
              <ArtSwap img={image}>
                {(pic, paired) => (
                  // eslint-disable-next-line @next/next/no-img-element -- a small, fixed thumbnail
                  <img
                    src={mediaUrl(pic.src)}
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
              <p className="type-kicker text-ink">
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
            {image && (
              <ArtSwap img={image}>
                {(pic) => <> · Picture: {creditLine(pic.credit)}</>}
              </ArtSwap>
            )}
          </p>
        </div>
      )}
    </div>
  );
}

/** Watch mode's letterbox: the verse read as a subtitle along the top, the
 * one speaking beside it, and the way back out along the bottom. */
/** A verse with what is said in it drawn as the reader draws dialogue:
 * bold by default, as Reading Settings choose, God's and Jesus' in gold.
 * Each word is its own box, so the one being read can swell and settle
 * again (`.atlas-cinema-word`) without moving the words around it. */
function Spoken({
  text,
  speech = [],
  word,
}: {
  text: string;
  speech?: { start: number; end: number; divine?: "god" | "jesus" }[];
  word?: [number, number];
}) {
  const said = (at: number) => speech.find((r) => at >= r.start && at < r.end);
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(/\S+/g)) {
    const from = m.index;
    const to = from + m[0].length;
    if (from > last) parts.push(text.slice(last, from));
    // a speech range can begin or end inside a word (“Get): cut it there
    const cuts = [
      from,
      ...speech
        .flatMap((r) => [r.start, r.end])
        .filter((c) => c > from && c < to),
      to,
    ].sort((a, b) => a - b);
    const now = word && word[0] < to && word[1] > from;
    parts.push(
      <span
        key={from}
        className="atlas-cinema-word"
        data-now={now ? "" : undefined}
      >
        {cuts.slice(0, -1).map((c, k) => {
          const piece = text.slice(c, cuts[k + 1]);
          const r = said(c);
          return r ? (
            <span
              key={c}
              className={r.divine ? "speech-divine" : "dialogue"}
              data-who={r.divine}
            >
              {piece}
            </span>
          ) : (
            piece
          );
        })}
      </span>,
    );
    last = to;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

/** Watch mode's notes switch, kept per device: off unless turned on. */
const WATCH_NOTES = "myrtle:watch-notes";

function Cinema({ scene, onLeave }: { scene: MiniScene; onLeave: () => void }) {
  const line = scene.line;
  const voice = scene.voice;
  // the reading's notes (atlas-pops.tsx), hidden in Watch mode unless asked
  // for, then one at a time over the foot of the map (Rob, 2026-12-08:
  // "should watch also have info bubbles optionally?")
  // drawn only once a reading plays in the browser, never on the server
  const [notes, setNotes] = useState(
    () => localStorage.getItem(WATCH_NOTES) === "on",
  );
  useEffect(() => {
    const html = document.documentElement;
    if (notes) html.dataset.cinemaNotes = "";
    else delete html.dataset.cinemaNotes;
    return () => {
      delete html.dataset.cinemaNotes;
    };
  }, [notes]);
  const toggleNotes = () => {
    localStorage.setItem(WATCH_NOTES, notes ? "off" : "on");
    setNotes(!notes);
  };
  return (
    <div className="atlas-cinema pointer-events-none absolute inset-0 z-40">
      <div className="atlas-cinema-bar absolute inset-x-0 top-0 h-[9vh]" />
      {/* the verse hangs from the bar over the map, the one speaking out
          past its edge, for depth (Rob, 2026-12-08: "the speaker and the
          verse bubble can overlay out of the letterboxing"); on wide
          screens the speaker stands at the card's left in a fixed column; on
          phones (Rob, 2026-12-12: "make sure the speaker medallion or name
          doesn't overlap the text") it sits on the card's top edge, name
          beside it, and the verse starts below */}
      {line && (
        <div className="absolute inset-x-0 top-[max(1rem,calc(9vh-2.5rem))] flex justify-center px-4 md:px-10">
          <div
            key={line.v}
            aria-live="polite"
            className={cn(
              "atlas-cinema-line relative max-w-3xl rounded-2xl px-5 py-3.5 transition-[opacity,translate] duration-700 ease-out motion-reduce:transition-none starting:-translate-y-2 starting:opacity-0 md:px-7 md:py-4",
              voice && "max-sm:mt-10 sm:ml-12 sm:pl-14 md:pl-16",
            )}
          >
            {voice && (
              <span
                key={voice.name}
                className="-mt-12 mb-1.5 flex items-end gap-2 sm:absolute sm:top-1/2 sm:-left-12 sm:m-0 sm:w-24 sm:-translate-y-1/2 sm:flex-col sm:items-center sm:gap-1.5 transition-[opacity,scale] duration-500 starting:scale-90 starting:opacity-0"
              >
                <span
                  data-speaking={voice.speaking ? "" : undefined}
                  className={cn("atlas-cinema-medal flex rounded-full")}
                >
                  {voice.god ? (
                    <GodMark size={72} />
                  ) : (
                    <Portrait
                      id={voice.portrait ?? ""}
                      alt=""
                      size={72}
                      kind={voice.kind}
                      variant="bust"
                      speaking={!!voice.speaking}
                    />
                  )}
                  <svg
                    aria-hidden
                    viewBox="0 0 40 32"
                    className="atlas-cinema-says w-10"
                  >
                    <path
                      d="M8 2h24a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H15l-8 6 1.5-6H8a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6Z"
                      fill="oklch(0.95 0.02 82)"
                      stroke="oklch(0.4 0.03 70 / 0.35)"
                      strokeWidth="1.2"
                    />
                    <circle
                      cx="13"
                      cy="13"
                      r="2.2"
                      fill="oklch(0.3 0.012 60)"
                    />
                    <circle
                      cx="20"
                      cy="13"
                      r="2.2"
                      fill="oklch(0.3 0.012 60)"
                    />
                    <circle
                      cx="27"
                      cy="13"
                      r="2.2"
                      fill="oklch(0.3 0.012 60)"
                    />
                  </svg>
                </span>
                <span className="mb-2 rounded-lg sm:mb-0 sm:line-clamp-2 sm:max-w-24 bg-[oklch(0.14_0.005_60/0.9)] px-2 py-0.5 text-center type-ui-label-s leading-tight text-balance text-white/80">
                  <span className="sr-only">
                    {voice.speaking ? "Speaking: " : "In this verse: "}
                  </span>
                  {voice.name}
                </span>
              </span>
            )}
            <p className="font-reading text-lg leading-snug [word-spacing:0.08em] text-pretty md:text-[1.375rem]">
              <span className="sr-only">Verse {line.v}: </span>
              <Spoken text={line.text} speech={line.speech} word={line.word} />
            </p>
          </div>
        </div>
      )}
      <div className="atlas-cinema-bar atlas-cinema-foot absolute inset-x-0 bottom-0 flex h-[9vh] items-center justify-end gap-1 px-4 md:px-6">
        <button
          type="button"
          role="switch"
          aria-checked={notes}
          onClick={toggleNotes}
          className={cn(
            "pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-full px-3 font-ui text-xs hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white",
            notes ? "text-white/90" : "text-white/60",
          )}
        >
          <MessageSquareText aria-hidden className="size-3.5" />
          {/* icons alone on phones, so the player beside them has room */}
          <span className="max-sm:sr-only">Notes {notes ? "on" : "off"}</span>
        </button>
        <button
          type="button"
          onClick={onLeave}
          className="pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-full px-3 font-ui text-xs text-white/60 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
        >
          <X aria-hidden className="size-3.5" />
          <span className="max-sm:sr-only">Show everything</span>
        </button>
      </div>
    </div>
  );
}

/** The Bible's lands, the Nile to the Persian Gulf, for a chapter that
 * names no place, and their middle. */
const LANDS: [[number, number], [number, number]] = [
  [28, 24],
  [50, 38],
];
const LANDS_MID = [39, 31] as const;
/** How far the reading's slow wander takes the map from its rest, in px. */
const DRIFT = { x: 46, y: 28 };
/** Half a named medallion (56px), with its ring and shadow. */
const MEDAL_HALF = 34;

/**
 * Padding for a frame the wander will play over: each side gains the
 * drift and half a medallion, so the places stay whole on screen at every
 * point of the loop. The right side also keeps the names, which run that
 * way. On a short or narrow screen the extra shrinks so the places still
 * fit, with at least 120px of open map between the paddings.
 */
function roomToDrift(
  m: MlMap,
  base: { top: number; bottom: number; left: number; right: number },
) {
  const { clientWidth: w, clientHeight: h } = m.getContainer();
  const fit = (want: number, open: number) =>
    Math.max(0, Math.min(want, Math.floor((open - 120) / 2)));
  const y = fit(DRIFT.y + MEDAL_HALF, h - base.top - base.bottom);
  const x = fit(DRIFT.x + MEDAL_HALF, w - base.left - base.right - 72);
  return {
    top: base.top + y,
    bottom: base.bottom + y,
    left: base.left + x,
    right: base.right + 72 + x,
  };
}

/**
 * The padding to give fitBounds for the map to end padded by `want`.
 * MapLibre adds the padding a camera move left on the map to the one a fit
 * is given, so a fit after a padded flight was padded twice, and in Watch
 * mode, between the verse and the scene, could not fit at all and stayed
 * on one place ("Map cannot fit within canvas"). The map takes `want` as
 * its own first, with what is on screen kept where it is, and the fit is
 * given none of its own.
 */
function fitPadding(
  m: MlMap,
  want: { top: number; bottom: number; left: number; right: number },
) {
  const { clientWidth: w, clientHeight: h } = m.getContainer();
  m.jumpTo({
    center: m.unproject([
      (want.left + w - want.right) / 2,
      (want.top + h - want.bottom) / 2,
    ]),
    padding: want,
  });
  return { top: 0, bottom: 0, left: 0, right: 0 };
}
