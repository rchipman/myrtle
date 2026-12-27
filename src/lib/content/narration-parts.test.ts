import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { hasFurther } from "@/lib/idea-cards";
import { visiblePath, visiblePaths } from "./paths";
import { UNVOICED_PATHS } from "./unvoiced-paths";

/**
 * paths-spotlight-narrated (Rob, 2026-12-25, of the Christmas path's Joseph
 * of Nazareth card: "this was skipped as well"): every kind of part the
 * Whole Story's narration has, every other path has too wherever it shows
 * that slide. The kinds are read from the Whole Story's own file, so a new
 * kind written there alone fails here until it has a rule saying when
 * another path shows it.
 */
type Stop = NonNullable<ReturnType<typeof visiblePath>>["sessions"][number];
type Narration = Record<string, unknown> & {
  stops: Record<string, Record<string, unknown>>;
  asides?: Record<string, unknown[]>;
  further?: Record<string, unknown>;
  furtherRead?: Record<string, unknown>;
};
type Ctx = { stop: Stop; first: boolean; last: boolean; opensArc: boolean };

const json = <T>(f: string) => JSON.parse(readFileSync(f, "utf8")) as T;
const narration = (id: string) =>
  json<Narration>(`content/paths/narration/${id}.json`);

/** Each part a stop's narration can hold: whether a stop shows it. */
const STOP_PARTS: Record<string, ((c: Ctx) => boolean) | "elsewhere"> = {
  welcome: () => true,
  leadIns: () => true,
  quizIntro: ({ stop }) => stop.quizzes.length > 0,
  explorerRecap: () => true,
  modeOffer: ({ first }) => first,
  // the last road stop ends the path: no hand-off
  handoff: ({ last }) => !last,
  spotlight: ({ stop }) => !!stop.spotlight,
  arcIntro: ({ opensArc }) => opensArc,
  // a stop's own reflect line; the path's reflectStop stands in otherwise
  reflectStop: () => false,
  // the pictures: slide-art-narration.test.ts and further-art-narration.test.ts
  art: "elsewhere",
  picture: "elsewhere",
};

/** Each part a path's narration holds once: whether the path needs it. */
const PATH_PARTS: Record<
  string,
  ((p: NonNullable<ReturnType<typeof visiblePath>>) => boolean) | "skip"
> = {
  path: "skip",
  status: "skip",
  award: () => true,
  options: () => true,
  arcAwards: (p) => p.arcs.length > 0,
  check: () => true,
  checkExplorer: () => true,
  review: () => true,
  reflectStop: () => true,
  // the lead-ins, checked by the asides they lead into (ASIDES)
  asides: "skip",
  further: () => true,
  furtherRead: () => true,
  stops: "skip",
};

/** An aside's lead-ins, needed where a stop shows that aside. */
const ASIDES: Record<string, (s: Stop) => boolean> = {
  world: (s) => !!s.world,
  spotlight: (s) => !!s.spotlight,
};

const whole = narration("whole-story");
const others = visiblePaths()
  .map((p) => p.id)
  .filter((id) => id !== "whole-story" && !UNVOICED_PATHS.includes(id));

describe("every part the Whole Story narrates has a rule", () => {
  it("each stop part", () => {
    const kinds = new Set(
      Object.values(whole.stops).flatMap((s) => Object.keys(s)),
    );
    expect([...kinds].filter((k) => !(k in STOP_PARTS))).toEqual([]);
  });
  it("each path part", () => {
    expect(Object.keys(whole).filter((k) => !(k in PATH_PARTS))).toEqual([]);
  });
  it("each aside", () => {
    expect(
      Object.keys(whole.asides ?? {}).filter((k) => !(k in ASIDES)),
    ).toEqual([]);
  });
});

describe.each(others)("%s narrates every part it shows", (id) => {
  const p = visiblePath(id)!;
  const n = narration(id);
  const road = p.sessions;
  const all = [...road, ...p.sideStops];

  it("every stop part", () => {
    const missing = all.flatMap((stop) => {
      const i = road.indexOf(stop);
      const ctx: Ctx = {
        stop,
        first: i === 0,
        last: i === road.length - 1,
        opensArc: !!stop.arc && (i <= 0 || road[i - 1].arc !== stop.arc),
      };
      return Object.entries(STOP_PARTS).flatMap(([kind, shows]) =>
        shows !== "elsewhere" && shows(ctx) && !n.stops[stop.id]?.[kind]
          ? [`${stop.id} ${kind}`]
          : [],
      );
    });
    expect(missing).toEqual([]);
  });

  it("every path part", () => {
    expect(
      Object.entries(PATH_PARTS).flatMap(([kind, needs]) =>
        needs !== "skip" && needs(p) && !n[kind] ? [kind] : [],
      ),
    ).toEqual([]);
  });

  it("the lead-ins of every aside it shows", () => {
    expect(
      Object.entries(ASIDES).flatMap(([kind, shows]) =>
        all.some(shows) && (n.asides?.[kind]?.length ?? 0) < 2 ? [kind] : [],
      ),
    ).toEqual([]);
  });

  it("an invitation and a reading for every Go further", () => {
    expect(
      all
        .flatMap((s) => s.ideaViews)
        .filter(hasFurther)
        .flatMap((k) => [
          ...(n.further?.[k.id] ? [] : [`${k.id} further`]),
          ...(n.furtherRead?.[k.id] ? [] : [`${k.id} furtherRead`]),
        ]),
    ).toEqual([]);
  });
});
