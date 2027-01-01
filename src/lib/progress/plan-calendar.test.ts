import { describe, expect, it } from "vitest";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { addDays } from "./dates";
import { EMPTY_PROGRESS, type PlanRecord } from "./model";
import { planCalendar } from "./plan-calendar";
import { planToday } from "./plan-words";
import type { PlanCatalog, PlanDay } from "./plans";

const NOW = Date.parse("2027-01-04T14:00:00Z");
const catalog: PlanCatalog = {
  books: BOOKS.map((b) => ({
    id: bookSlug(b),
    testament: b.testament,
    chapters: Array.from({ length: b.chapters }, () => 4),
  })),
  ideas: [],
  paths: [],
};
const plan: PlanRecord = {
  id: "plan000001",
  seq: 1,
  what: ["bible"],
  start: "2027-01-04",
  end: "2028-01-03",
  begun: [1, NOW],
  at: NOW,
  day: "2027-01-04",
};
const ahead = (p = plan, today = "2027-01-04", progress = EMPTY_PROGRESS) =>
  planToday(p, progress, today, catalog)!.ahead;
const make = (
  days: PlanDay[] = ahead(),
  more: Partial<Parameters<typeof planCalendar>[0]> = {},
) =>
  planCalendar({
    id: plan.id,
    days,
    names: { paths: [] },
    time: "07:00",
    zone: "America/New_York",
    site: "https://myrtlebible.org",
    now: NOW,
    ...more,
  });

const unfold = (ics: string) => ics.replaceAll("\r\n ", "").split("\r\n");
/** The lines of each block of one kind. */
const blocks = (ics: string, kind: string) =>
  ics
    .replaceAll("\r\n ", "")
    .split(`BEGIN:${kind}\r\n`)
    .slice(1)
    .map((b) => b.split(`END:${kind}`)[0].split("\r\n"));
const value = (lines: string[], name: string) =>
  lines
    .find((l) => l.startsWith(`${name}:`) || l.startsWith(`${name};`))
    ?.replace(/^[^:]*:/, "");
const wall = (s: string) =>
  Date.parse(s.replace(/(....)(..)(..)T(..)(..)(..)Z?/, "$1-$2-$3T$4:$5:$6Z"));
const shift = (s: string) =>
  (s[0] === "-" ? -1 : 1) *
  (Number(s.slice(1, 3)) * 60 + Number(s.slice(3))) *
  60_000;

/** When each event rings, worked out from the file's own zone alone. */
function moments(ics: string): number[] {
  const rules = [...blocks(ics, "STANDARD"), ...blocks(ics, "DAYLIGHT")]
    .map((b) => ({
      from: wall(value(b, "DTSTART")!),
      to: shift(value(b, "TZOFFSETTO")!),
    }))
    .sort((a, b) => a.from - b.from);
  return blocks(ics, "VEVENT").map((e) => {
    const at = wall(value(e, "DTSTART")!);
    return at - rules.filter((r) => r.from <= at).at(-1)!.to;
  });
}

describe("a plan as a calendar file", () => {
  it("has one event a day, with its reading, its link and an alert", () => {
    const events = blocks(make(), "VEVENT");
    expect(events).toHaveLength(365);
    const [first] = events;
    expect(value(first, "UID")).toBe("plan000001-2027-01-04@myrtlebible.org");
    expect(first).toContain("DTSTART;TZID=America/New_York:20270104T070000");
    expect(value(first, "SUMMARY")).toMatch(/^Myrtle: Genesis 1 to \d$/);
    expect(value(first, "URL")).toBe("https://myrtlebible.org/bible/gen/1");
    expect(first).toContain("TRIGGER:PT0S");
    expect(new Set(events.map((e) => value(e, "UID"))).size).toBe(365);
  });

  it.each([
    "America/New_York",
    "Europe/Dublin",
    "Australia/Lord_Howe",
    "Asia/Kolkata",
    "UTC",
  ])("rings at the same local time all year in %s", (zone) => {
    const clock = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      hour: "2-digit",
      minute: "2-digit",
    });
    const times = moments(make(undefined, { zone, time: "06:30" }));
    expect(new Set(times.map((t) => clock.format(t)))).toEqual(
      new Set(["06:30"]),
    );
  });

  it("writes New York's two changes of 2027 to the minute", () => {
    const starts = [
      ...blocks(make(), "DAYLIGHT"),
      ...blocks(make(), "STANDARD"),
    ].map((b) => value(b, "DTSTART"));
    expect(starts).toContain("20270314T020000");
    expect(starts).toContain("20271107T020000");
    expect(starts).toHaveLength(3);
  });

  it("keeps to the format: CRLF, lines of 75 bytes, escaped words", () => {
    const names = {
      paths: [
        {
          id: "road",
          title: "Jesús, his road; and a very long name that runs past it all",
          summary: "",
          sessions: [],
          sideStops: [],
        },
      ],
    };
    const ics = make(
      [
        {
          day: "2027-01-04",
          parts: [
            { key: "s", kind: "stop", path: "road", stop: "one", minutes: 9 },
          ],
        },
      ],
      { names },
    );
    // METHOD makes it an invitation, which needs an organizer
    expect(ics).not.toContain("METHOD");
    expect(ics.replaceAll("\r\n", "")).not.toMatch(/[\r\n]/);
    for (const line of ics.split("\r\n"))
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(unfold(ics).join("\n")).toContain("Jesús\\, his road\\; and");
  });

  it("added again, a day keeps its id and is newer", () => {
    const [a] = blocks(make(), "VEVENT");
    const [b] = blocks(make(undefined, { now: NOW + 60_000 }), "VEVENT");
    expect(value(b, "UID")).toBe(value(a, "UID"));
    expect(Number(value(b, "SEQUENCE"))).toBeGreaterThan(
      Number(value(a, "SEQUENCE")),
    );
  });

  it("starts from today, without what is read", () => {
    const today = addDays(plan.start, 1);
    const [d1, d2] = ahead();
    const chapters = [...d1.parts, ...d2.parts].map((p, i) => ({
      book: "genesis",
      chapter: i + 1,
      read: true,
      at: NOW,
      day: i < d1.parts.length ? plan.start : today,
    }));
    const left = ahead(plan, today, { ...EMPTY_PROGRESS, chapters });
    expect(left[0].day).toBe(addDays(plan.start, 2));
  });

  it("keeps three years of the Bible under Google Calendar's 1 MB", () => {
    const end = addDays(plan.start, 3 * 365 - 1);
    const ics = make(ahead({ ...plan, end }));
    expect(new TextEncoder().encode(ics).length).toBeLessThan(1_000_000);
  });
});
