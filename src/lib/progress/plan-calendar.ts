/**
 * A reading plan as an iCalendar file (RFC 5545) for the reader's own calendar
 * (reading-plans-calendar): one event a day with that day's reading, a link
 * that opens it, and an alert at the time the reader picked. Made in the
 * browser; nothing is sent anywhere.
 *
 * Times are named in the reader's time zone, with the zone's clock changes
 * written into the file, so 7:00 stays 7:00 across them: some calendars read a
 * time with no zone as UTC. An event's id is its plan and day, so a calendar
 * that matches ids replaces a day that is added again.
 */
import { addDays, type Day } from "./dates";
import { minutesIn, openPart, partsLabel, type PlanNames } from "./plan-words";
import type { PlanDay } from "./plans";

export function planCalendar({
  id,
  days,
  names,
  time,
  zone,
  site,
  now,
}: {
  /** The plan's id. */
  id: string;
  /** The days with something to read, in order. */
  days: readonly PlanDay[];
  names: PlanNames;
  /** "07:00", on the reader's own clock. */
  time: string;
  /** Their time zone, "America/New_York". */
  zone: string;
  /** Where the links go, "https://myrtlebible.org". */
  site: string;
  now: number;
}): string {
  const stamp = utc(now);
  const clock = `${time.replace(":", "")}00`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Myrtle//Reading plan//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...(days.length > 0
      ? zoneLines(zone, days[0].day, days[days.length - 1].day)
      : []),
    ...days.flatMap(({ day, parts }) => {
      const reading = partsLabel(parts, names);
      const minutes = Math.max(1, Math.round(minutesIn(parts)));
      const link = `${site}${openPart(parts[0], names).href}`;
      return [
        "BEGIN:VEVENT",
        `UID:${id}-${day}@myrtlebible.org`,
        `DTSTAMP:${stamp}`,
        // Later each time it is made, so a calendar keeps the newest.
        `SEQUENCE:${Math.floor(now / 60_000)}`,
        `DTSTART;TZID=${zone}:${compact(day)}T${clock}`,
        `DURATION:PT${minutes}M`,
        `SUMMARY:${text(`Myrtle: ${reading}`)}`,
        `DESCRIPTION:${text(
          `About ${minutes} ${minutes === 1 ? "minute" : "minutes"}. Start here: ${link}\nWhere you are in your plan: ${site}/journey`,
        )}`,
        `URL:${link}`,
        "TRANSP:TRANSPARENT",
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        `DESCRIPTION:${text(reading)}`,
        "TRIGGER:PT0S",
        "END:VALARM",
        "END:VEVENT",
      ];
    }),
    "END:VCALENDAR",
  ];
  return lines.map((l) => `${fold(l)}\r\n`).join("");
}

/** Gives the browser the file to save, or to open in the reader's calendar. */
export function downloadCalendar(ics: string) {
  const url = URL.createObjectURL(
    new Blob([ics], { type: "text/calendar;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "myrtle-reading-plan.ics";
  a.click();
  // Some browsers start the download after click() returns.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const compact = (day: Day) => day.replaceAll("-", "");

const utc = (at: number) =>
  `${new Date(at).toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`;

const text = (s: string) =>
  s.replace(/[\\;,]/g, (c) => `\\${c}`).replaceAll("\n", "\\n");

/** A line over 75 bytes goes on, after a space, on the next; no letter is cut. */
function fold(line: string): string {
  const bytes = new TextEncoder();
  let out = "";
  let room = 75;
  for (const c of line) {
    const size = bytes.encode(c).length;
    if (size > room) {
      out += "\r\n ";
      room = 74;
    }
    out += c;
    room -= size;
  }
  return out;
}

const HOUR = 3_600_000;

/**
 * The zone's rules over these days: what its clocks say at the start, then
 * each change, one block apiece.
 */
function zoneLines(zone: string, first: Day, last: Day): string[] {
  const clock = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  });
  /** How far the zone's clocks are ahead of UTC at a moment, in ms. */
  const ahead = (at: number) => {
    const p = Object.fromEntries(
      clock.formatToParts(at).map((x) => [x.type, Number(x.value)]),
    );
    return (
      Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) -
      Math.floor(at / 1000) * 1000
    );
  };
  const begin = Date.parse(`${addDays(first, -2)}T00:00:00Z`);
  const end = Date.parse(`${addDays(last, 2)}T00:00:00Z`);
  const block = (at: number, from: number, to: number) => {
    // "Standard" is only a name here: each block's own offsets are what count.
    const kind = to > from ? "DAYLIGHT" : "STANDARD";
    return [
      `BEGIN:${kind}`,
      `DTSTART:${utc(at + from).slice(0, -1)}`,
      `TZOFFSETFROM:${offset(from)}`,
      `TZOFFSETTO:${offset(to)}`,
      `END:${kind}`,
    ];
  };
  let was = ahead(begin);
  const lines = block(begin, was, was);
  for (let at = begin; at < end; at += 24 * HOUR) {
    if (ahead(at + 24 * HOUR) === was) continue;
    // The change is in this day: halve it down to the minute.
    let [lo, hi] = [at, at + 24 * HOUR];
    while (hi - lo > 60_000) {
      const mid = lo + Math.floor((hi - lo) / 120_000) * 60_000;
      if (ahead(mid) === was) lo = mid;
      else hi = mid;
    }
    lines.push(...block(hi, was, ahead(hi)));
    was = ahead(hi);
  }
  return ["BEGIN:VTIMEZONE", `TZID:${zone}`, ...lines, "END:VTIMEZONE"];
}

/** "-0500". */
function offset(ms: number): string {
  const m = Math.abs(ms) / 60_000;
  const two = (n: number) => String(Math.floor(n)).padStart(2, "0");
  return `${ms < 0 ? "-" : "+"}${two(m / 60)}${two(m % 60)}`;
}
