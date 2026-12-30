"use client";
/**
 * When a weaving is woven before the reader (dive-weaving-moment): a band
 * finished since they last looked weaves in on the loom where it stands, and
 * the last sitting's lifts the whole to the middle of the screen
 * (WeavingCelebration). Neither starts until the loom is on the screen and
 * the page is still, so the answer just given is never covered and nobody
 * misses it. Each plays once, kept in `seen`. With reduced motion nothing
 * plays: the weaving is simply there, finished.
 */
import { useEffect, useRef, useState, type RefObject } from "react";
import type { WeavingView } from "@/lib/content/dive-weaving";
import { useProgress } from "@/lib/progress/hooks";
import { markSeen } from "@/lib/progress/store";
import {
  weavingKey,
  wovenKeys,
  type WeavingStanding,
} from "@/lib/progress/weaving";
import { BAND_ROWS, type WeavingPlay } from "./dive-weaving";

/** Kept clear around it at the screen's edges, in px, before it lifts. */
const EDGE = 12;
/** The page has stopped moving when nothing has scrolled for this long. */
const STILL_MS = 250;
/** Time to read what an answer said, when the loom is already in view. */
const ANSWER_MS = 1800;
/** One row of stitches on the loom. */
export const ROW_MS = 100;

const onLoom = (weaving: string[], grown: number): WeavingPlay => ({
  weaving,
  grown,
  off: false,
  gold: false,
  diamond: false,
});

export function useWeavingMoment(
  view: WeavingView,
  standing: WeavingStanding | null,
  spot: RefObject<HTMLElement | null>,
) {
  const seen = useProgress()?.seen;
  /** How many of the new bands have woven in so far. */
  const [grown, setGrown] = useState(0);
  const [lift, setLift] = useState<"no" | "rising" | "up" | "landing">("no");
  const [origin, setOrigin] = useState<HTMLElement | null>(null);
  /** The page has been open a moment, so what is new was just answered. */
  const opened = useRef(false);
  useEffect(() => {
    const t = window.setTimeout(() => (opened.current = true), 1000);
    return () => window.clearTimeout(t);
  }, []);

  // progress is null on the server and at hydration, so this is the browser
  const reduce =
    !!standing && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fresh = (key: string) => !!seen && !(key in seen);
  const finish = !!standing?.offLoom && fresh(weavingKey(view.id));
  const woven = view.sittings.filter((_, i) => standing?.finished[i]);
  /** The sittings whose bands haven't been watched, which may be out of turn. */
  const unseen = woven
    .filter((s) => fresh(weavingKey(view.id, s.id)))
    .map((s) => s.id);
  const count = unseen.length;
  const newBands = !standing?.offLoom && count > 0;
  const due = !standing ? null : finish ? "finish" : newBands ? "bands" : null;
  /** One band alone weaves in the lift: the newest, or the cloth's last. */
  const last = unseen.at(-1) ?? view.sittings.at(-1)?.id ?? "";
  const keys = standing ? wovenKeys(view, standing).join() : "";

  useEffect(() => {
    if (!due || lift !== "no") return;
    if (reduce) {
      markSeen(keys.split(","));
      return;
    }
    let wait = 0;
    let row = 0;
    const weave = () => {
      let n = 0;
      row = window.setInterval(() => {
        n++;
        setGrown(n / BAND_ROWS);
        if (n < count * BAND_ROWS) return;
        window.clearInterval(row);
        markSeen(keys.split(","));
        setGrown(0);
      }, ROW_MS);
    };
    const look = () => {
      const r = spot.current?.getBoundingClientRect();
      if (!r?.height) return;
      const middle = r.top + r.height / 2;
      const centred = middle > EDGE && middle < window.innerHeight - EDGE;
      const whole = r.top >= EDGE && r.bottom <= window.innerHeight - EDGE;
      // a screen too short to hold it: it rises in the middle by itself
      const tooTall = r.height > window.innerHeight - 2 * EDGE;
      if (due === "bands" ? !centred : !(whole || (tooTall && centred))) return;
      // one thing at a time: a sheet, an open picture or another celebration
      // goes first
      if (document.querySelector('[aria-modal="true"], dialog[open]'))
        return settle(1000);
      stop();
      if (due === "bands") return weave();
      setOrigin(whole ? spot.current : null);
      setLift("rising");
    };
    const settle = (ms: number) => {
      window.clearTimeout(wait);
      wait = window.setTimeout(look, ms);
    };
    const moved = () => settle(STILL_MS);
    const stop = () => {
      window.clearTimeout(wait);
      window.removeEventListener("scroll", moved, true);
      window.removeEventListener("resize", moved);
    };
    window.addEventListener("scroll", moved, { capture: true, passive: true });
    window.addEventListener("resize", moved);
    settle(opened.current ? ANSWER_MS : STILL_MS);
    return () => {
      stop();
      window.clearInterval(row);
    };
  }, [due, lift, reduce, keys, count, spot]);

  const play =
    reduce || !due || lift === "up" || lift === "landing"
      ? undefined
      : due === "finish"
        ? onLoom([last], 0)
        : onLoom(unseen, grown);
  return {
    play,
    lifted: lift !== "no",
    /** The sitting whose band weaves in while it is lifted. */
    last,
    /** Its place on the page is empty while it is up, and filled again under
     * it as it lands. */
    away:
      lift === "up"
        ? { opacity: 0, transition: "opacity .15s" }
        : lift === "landing"
          ? { opacity: 1, transition: "opacity .15s .3s" }
          : undefined,
    origin,
    /** "up" once it has left the page, "landing" as it starts back, "down" when it is set back. */
    set: (to: "up" | "landing" | "down") => {
      if (to !== "down") return setLift(to);
      markSeen([
        ...keys.split(","),
        // its own celebration told of the award, so no toast follows
        ...(standing?.diamond ? [`award:${view.awardId}`] : []),
      ]);
      setLift("no");
    },
  };
}
