/**
 * "Around the same time" for the date card: world events near a date in the
 * prose, so a reader can set the biblical story beside the rest of the world
 * (Rob, 2026-12-07). Imported straight from content/world-events.json, like
 * the art manifests, because the date card also renders inside client
 * components. The validator checks the file's shape and sources.
 */
import data from "../../content/world-events.json";
import { SHOW_DRAFTS } from "./drafts";
import type { EventType } from "./event-types";
import { dateSpan } from "./then-now";

export type WorldEventView = {
  id: string;
  title: string;
  /** What kind of event: its icon. */
  type: EventType;
  /** Where the Bible names it: its mark is a circle. */
  bible?: string;
  text: string;
  region: string;
  /** Ready to show: "About 2560 BC", "490 BC", "AD 79", "4 BC to AD 30". */
  when: string;
};

type Raw = {
  id: string;
  title: string;
  type: EventType;
  bible?: string;
  year: { from: number; to: number };
  about: boolean;
  region: string;
  claim: { text: string };
  status: string;
};

const EVENTS = (data.events as Raw[]).filter(
  (e) => SHOW_DRAFTS || e.status !== "draft",
);

const year = (y: number) => (y < 0 ? `${-y} BC` : `AD ${y}`);

/** "About 1479 to 1458 BC", "AD 79", "4 BC to AD 30". */
export function formatYears(from: number, to: number, about: boolean) {
  let s: string;
  if (from === to) s = year(from);
  else if (to < 0) s = `${-from} to ${-to} BC`;
  else if (from > 0) s = `AD ${from} to ${to}`;
  else s = `${year(from)} to ${year(to)}`;
  return about ? `About ${s}` : s;
}

/** A small, stable hash, so the same chip shows the same first event. */
function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * Events near a date, in the order a card shows them. Near means within a
 * margin that grows with age (25 years, more for older dates, where dates are
 * looser), widened until at least two turn up. The list is turned to start
 * at a place set by `seed` (the chip's id), so two dates from the same era on
 * a page lead with different events, and "Another" walks the rest.
 */
export function eventsAround(
  date: string,
  seed: string,
  events: Raw[] = EVENTS,
): WorldEventView[] {
  const span = dateSpan(date);
  if (!span) return [];
  const [from, to] = span;
  let pad = Math.max(25, Math.round(Math.abs(from) * 0.04));
  let near: Raw[] = [];
  for (let i = 0; i < 4 && near.length < 2; i++, pad *= 2)
    near = events.filter(
      (e) => e.year.to >= from - pad && e.year.from <= to + pad,
    );
  const mid = (from + to) / 2;
  near.sort(
    (a, b) =>
      Math.abs((a.year.from + a.year.to) / 2 - mid) -
      Math.abs((b.year.from + b.year.to) / 2 - mid),
  );
  const start = near.length ? hash(seed + date) % near.length : 0;
  return [...near.slice(start), ...near.slice(0, start)].map((e) => ({
    id: e.id,
    title: e.title,
    type: e.type,
    ...(e.bible && { bible: e.bible }),
    text: e.claim.text,
    region: e.region,
    when: formatYears(e.year.from, e.year.to, e.about),
  }));
}
