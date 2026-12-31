"use client";
/**
 * React hooks over the progress store. Every hook returns null on the server
 * and during hydration, and the real values afterwards, so pages prerender the
 * same for everyone and never read the clock or storage at build time (which
 * cacheComponents forbids outside Suspense).
 */
import { count, pageTestament } from "@/lib/analytics";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import type { Award, Station } from "@/lib/content/schema";
import { localDay, type Day } from "./dates";
import type { ProgressState } from "./model";
import { journeySummary } from "./milestones";
import { READ_CREDIT_SECONDS, type Catalog } from "./rules";
import {
  addUseTime,
  getProgress,
  recordIdeaRead,
  subscribeProgress,
} from "./store";
import type { TimeUse } from "./model";

/** The reader's progress, or null before hydration. */
export function useProgress(): ProgressState | null {
  return useSyncExternalStore(subscribeProgress, getProgress, () => null);
}

function subscribeDay(onChange: () => void) {
  const tick = window.setInterval(onChange, 60_000);
  document.addEventListener("visibilitychange", onChange);
  window.addEventListener("focus", onChange);
  return () => {
    window.clearInterval(tick);
    document.removeEventListener("visibilitychange", onChange);
    window.removeEventListener("focus", onChange);
  };
}

/** The reader's local day ("2026-12-05"), or null before hydration. Rolls over at midnight. */
export function useToday(): Day | null {
  return useSyncExternalStore(
    subscribeDay,
    () => localDay(Date.now()),
    () => null,
  );
}

export type JourneyData = {
  catalog: Catalog;
  stations: Station[];
  awards: Award[];
  /** Card titles by idea id, for celebrations ("Card collected: …"). */
  cardTitles?: Record<string, string>;
  /** Each book's era by id and lowercase OSIS, for the awards' sketches. */
  bookEras?: Record<string, string>;
  /** Each book's guided reflection arcs, as chapter ranges by book slug. */
  reflectArcs?: Record<string, Array<{ from: number; to: number }>>;
};

/**
 * Everything derived from progress (XP, station with the review gates applied,
 * streaks, reviews, awards, cards and milestones), or null before hydration.
 */
/** The journey data from /api/journey, once per tab, shared by every user. */
let journeyData: JourneyData | null = null;
let journeyLoad: Promise<void> | null = null;
const journeyWaiting = new Set<() => void>();

function loadJourneyData() {
  journeyLoad ??= fetch("/api/journey")
    .then((r) => (r.ok ? (r.json() as Promise<JourneyData>) : null))
    .then((d) => {
      journeyData = d;
      journeyWaiting.forEach((f) => f());
    })
    .catch(() => {
      // offline or a failed deploy: try again next time something asks
      journeyLoad = null;
    });
}

/**
 * The journey data: what the page handed over (the My Journey pages, which
 * need it to draw at all), or else fetched once for the badge and the
 * celebrations. Null until it arrives, as progress is null until hydration.
 */
/** Static JSON fetched once per tab and shared (the My Journey extras). */
const fetchedJson = new Map<
  string,
  {
    data: unknown;
    load: Promise<void> | null;
    failed: boolean;
    waiting: Set<() => void>;
  }
>();

function jsonEntry(url: string) {
  let e = fetchedJson.get(url);
  if (!e)
    fetchedJson.set(
      url,
      (e = { data: null, load: null, failed: false, waiting: new Set() }),
    );
  return e;
}

/** Asks for it unless it is here or on its way; one that failed is asked for again. */
function loadJson(url: string) {
  const e = jsonEntry(url);
  const tell = () => e.waiting.forEach((w) => w());
  e.load ??= fetch(url)
    .then((r) => {
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return r.json();
    })
    .then((d) => {
      e.data = d;
      e.failed = false;
      tell();
    })
    .catch(() => {
      e.load = null;
      e.failed = true;
      tell();
    });
}

/**
 * JSON from a static route, fetched once per tab when first asked for, or
 * null until it arrives. A null url asks for nothing (a section that does not
 * need it).
 */
export function useFetchedJson<T>(url: string | null): T | null {
  // Kept between renders: a new one each time would subscribe again, and so
  // ask again for one that failed on every render.
  const subscribe = useCallback(
    (f: () => void) => {
      if (!url) return () => {};
      const e = jsonEntry(url);
      e.waiting.add(f);
      loadJson(url);
      return () => {
        e.waiting.delete(f);
      };
    },
    [url],
  );
  return useSyncExternalStore(
    subscribe,
    () => (url ? (jsonEntry(url).data as T | null) : null),
    () => null,
  );
}

/** Whether useFetchedJson's last try at a url failed, and a way to try again. */
export function useFetchFailed(url: string): [boolean, () => void] {
  const failed = useSyncExternalStore(
    (f) => {
      const e = jsonEntry(url);
      e.waiting.add(f);
      return () => e.waiting.delete(f);
    },
    () => jsonEntry(url).failed,
    () => false,
  );
  return [failed, () => loadJson(url)];
}

export function useJourneyData(given?: JourneyData): JourneyData | null {
  const fetched = useSyncExternalStore(
    (f) => {
      if (given) return () => {};
      journeyWaiting.add(f);
      loadJourneyData();
      return () => journeyWaiting.delete(f);
    },
    () => journeyData,
    () => null,
  );
  return given ?? fetched;
}

export function useJourney(data: JourneyData | null) {
  const progress = useProgress();
  const today = useToday();
  return useMemo(() => {
    if (!progress || !today || !data) return null;
    return {
      progress,
      today,
      ...journeySummary(
        progress,
        data.catalog,
        data.stations,
        data.awards,
        today,
      ),
    };
  }, [progress, today, data]);
}

/**
 * Counts the seconds a key idea is actually being read: the tab visible, the
 * window focused and the article on screen. After READ_CREDIT_SECONDS it
 * records the read. Seconds are counted on a 1-second tick, so opening and
 * leaving ideas quickly earns nothing. Returns true once credited today.
 */
export function useReadCredit(
  target: RefObject<Element | null>,
  idea: string,
  book: string,
  /** Inside a Path session: credited to the session, apart from the book. */
  session?: string,
): boolean {
  const progress = useProgress();
  const today = useToday();
  const creditedToday =
    !!progress &&
    !!today &&
    progress.reads.some(
      (r) => r.idea === idea && r.session === session && r.day === today,
    );
  const hydrated = progress !== null;
  const [inView, setInView] = useState(false);
  const seconds = useRef(0);

  useEffect(() => {
    const el = target.current;
    // Every supported browser has IntersectionObserver; without it, no credit.
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([e]) => setInView(e.isIntersecting && e.intersectionRatio > 0),
      { threshold: [0, 0.01] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [target]);

  useEffect(() => {
    seconds.current = 0;
  }, [idea]);

  useEffect(() => {
    if (creditedToday || !inView || !hydrated) return;
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible" || !document.hasFocus())
        return;
      seconds.current += 1;
      if (seconds.current >= READ_CREDIT_SECONDS) {
        window.clearInterval(id);
        recordIdeaRead(idea, book, Date.now(), session);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [creditedToday, inView, idea, book, session, hydrated]);

  return creditedToday;
}

/**
 * Counts the time something runs (a reading heard, Watch mode on) toward the
 * usage awards: a slice every half minute, and what's left when it stops.
 */
export function useTimeSpent(kind: TimeUse, running: boolean) {
  useEffect(() => {
    if (!running) return;
    // one count each time it starts playing (reader-analytics)
    if (kind === "listen")
      count("listen_started", { testament: pageTestament() });
    else count("watch_started");
    let since = Date.now();
    const tick = () => {
      const now = Date.now();
      // a sleeping laptop isn't listening: at most a slice and a bit
      addUseTime(kind, Math.min(45, (now - since) / 1000), now);
      since = now;
    };
    const t = setInterval(tick, 30_000);
    return () => {
      clearInterval(t);
      tick();
    };
  }, [kind, running]);
}
