/**
 * Every review preset in content/dev/review-states.json applies against the
 * real content, and the award ones reach what they say they show.
 */
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { pathIndex } from "@/lib/content/paths";
import {
  journeyAwards,
  journeyCatalog,
  journeyStations,
} from "@/lib/content/site-content";
import {
  REVIEW_PRESETS,
  presetPathIds,
  reviewPreset,
} from "@/lib/dev/review-presets";
import {
  buildRecipe,
  reachedSeen,
  type RecipeContent,
} from "@/lib/dev/review-state";
import { nextLift, type Journey } from "@/components/progress/lifts";
import { localDay } from "@/lib/progress/dates";
import { journeySummary } from "@/lib/progress/milestones";
import { reachedKeys } from "@/lib/progress/rules";
import { bookTestStanding } from "@/lib/progress/chapters";
import { pathProgress, type PathInfo } from "@/lib/progress/path";
import { pathTestStanding } from "@/lib/progress/path-test";
import {
  bibleAwardsEarned,
  journeyBibleAwards,
} from "@/lib/progress/bible-awards";
import { arcAwards, biblePanel } from "@/components/progress/bible-panel";
import { deckAwards } from "@/lib/progress/deck-awards";
import { deckSets } from "@/lib/progress/deck-sets";
import { ARCS } from "@/components/passport/arcs";
import { startOf } from "@/components/passport/flip-passport";
import { readerArcs } from "@/components/passport/path-arcs";
import { bibleBookProgress } from "@/lib/progress/rules";

const NOW = new Date(2026, 11, 15, 9, 30).getTime();
const content: RecipeContent = {
  catalog: journeyCatalog(),
  paths: presetPathIds(REVIEW_PRESETS)
    .map((id) => pathIndex(id))
    .filter((p): p is PathInfo => p !== null),
  stations: journeyStations(),
  awards: journeyAwards(),
};
const build = (name: string) =>
  buildRecipe(reviewPreset(name)!.recipe!, content, NOW);

describe("review presets", () => {
  it("are named once each, say what they show, and build", () => {
    const names = REVIEW_PRESETS.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
    for (const p of REVIEW_PRESETS) {
      expect(p.name).toMatch(/^[a-z0-9-]+$/);
      expect(p.shows.length).toBeGreaterThan(10);
      // The summary too: a state can build and still hang the page it opens.
      if (p.recipe)
        expect(() =>
          journeySummary(
            buildRecipe(p.recipe!, content, NOW),
            content.catalog,
            content.stations!,
            content.awards!,
            localDay(NOW),
          ),
        ).not.toThrow();
    }
  });

  it("stamp Genesis, seal the Torah and stamp the passport as they say", () => {
    const done = (s: ReturnType<typeof build>, id: string) =>
      bibleBookProgress(s).find((b) => b.id === id)?.complete;
    expect(done(build("genesis-stamp"), "genesis")).toBe(true);
    expect(done(build("mid-genesis"), "genesis")).toBe(false);

    const seals = build("torah-seals");
    const chapters = (id: string) =>
      content.catalog.books.find((b) => b.id === id)!.chapters ?? [];
    expect(bookTestStanding(seals, "genesis", chapters("genesis")).tier).toBe(
      "gold",
    );
    expect(bookTestStanding(seals, "exodus", chapters("exodus")).tier).toBe(
      "silver",
    );
    expect(
      bookTestStanding(seals, "leviticus", chapters("leviticus")).tier,
    ).toBe("bronze");

    const whole = content.paths.find((p) => p.id === "whole-story")!;
    expect(pathProgress(build("passport-half"), whole).completed).toBe(14);
    expect(pathProgress(build("passport-full"), whole).finished).toBe(true);
    expect(pathTestStanding(build("passport-sealed"), whole).tier).toBe("gold");
  });

  it("earn the Bible's awards as they say", () => {
    const summary = (name: string) =>
      journeySummary(
        build(name),
        content.catalog,
        content.stations!,
        content.awards!,
        localDay(NOW),
      );
    const earned = (name: string) =>
      bibleAwardsEarned(journeyBibleAwards(summary(name)));
    expect(earned("new-testament-read")).toBe(1);
    expect(earned("bible-reflected")).toBe(6);
    expect(earned("new-testament-sealed")).toBe(1);
    expect(earned("new-testament-silver")).toBe(3);
    expect(earned("bible-sealed")).toBe(8);

    const { OT, NT } = summary("new-testament-sealed").facts.testamentTests!;
    expect(NT).toMatchObject({ open: true, best: null, tier: null });
    expect(NT.books).toEqual({ sealed: 27, total: 27, next: null });
    expect(OT.open).toBe(false);
    expect(OT.books).toEqual({ sealed: 0, total: 39, next: "genesis" });
  });

  it("show an arc earned exactly when the passport has its visa", () => {
    const whole = content.paths.find((p) => p.id === "whole-story")!;
    const earned = (name: string) => {
      const state = build(name);
      const arcs = arcAwards(state, content.paths);
      const held = startOf(readerArcs(whole, pathProgress(state, whole))!);
      expect(arcs.map((a) => a.earned)).toEqual(
        ARCS.map((a) => held.has(`visa-${a.n}`)),
      );
      return arcs.filter((a) => a.earned).length;
    };
    expect(earned("bible-sections-partway")).toBe(2);
    expect(earned("passport-half")).toBe(3);
    expect(earned("passport-full")).toBe(7);
    expect(earned("mid-genesis")).toBe(0);
    // the row's steps are the path's own
    const all = arcAwards(build("passport-full"), content.paths);
    expect(all.reduce((n, a) => n + a.steps, 0)).toBe(whole.sessions.length);
  });

  it("count the arcs and the sections in the Bible panel's total", () => {
    const state = build("bible-sections-partway");
    const sum = journeySummary(
      state,
      content.catalog,
      content.stations!,
      content.awards!,
      localDay(NOW),
    );
    const panel = biblePanel({ ...sum, progress: state }, content.paths);
    expect(panel).toMatchObject({ earned: 3, total: 31 });
    expect(
      panel.sections.filter((s) => s.read).map((s) => [s.name, s.read]),
    ).toEqual([
      ["Law", 94],
      ["Gospels and Acts", 117],
    ]);
  });

  it("reach a set of decks, and part of another", () => {
    const sum = journeySummary(
      build("bible-sections-partway"),
      content.catalog,
      content.stations!,
      content.awards!,
      localDay(NOW),
    );
    const sets = deckSets(content.catalog, sum.cards);
    expect(sets).toHaveLength(9);
    expect(
      sets
        .filter((s) => s.complete)
        .map((s) => [s.name, s.complete, s.decks.length, s.earned]),
    ).toEqual([
      ["Law", 3, 5, false],
      ["Wisdom", 5, 5, true],
    ]);
    // every deck is out, so every set can be completed
    expect(sets.flatMap((s) => s.decks).every((d) => d.cards)).toBe(true);
  });

  it("raise a deck, and a testament's decks, as they say", () => {
    const decks = (name: string) => {
      const sum = journeySummary(
        build(name),
        content.catalog,
        content.stations!,
        content.awards!,
        localDay(NOW),
      );
      const sets = deckSets(content.catalog, sum.cards);
      return {
        genesis: sum.deckLevels.get("genesis"),
        awards: deckAwards(sets, sum.deckLevels).map((a) => a.level),
        sets: sets.filter((s) => s.earned).length,
      };
    };
    const none = [null, null, null];
    expect(decks("new-testament-read")).toEqual({ awards: none, sets: 0 });
    expect(decks("genesis-deck-bronze")).toEqual({
      genesis: "bronze",
      awards: none,
      sets: 0,
    });
    expect(decks("genesis-deck").genesis).toBe("gold");
    expect(decks("explorer-deck").genesis).toBe("stamp");
    expect(decks("new-testament-decks")).toEqual({
      awards: [null, null, "stamp"],
      sets: 3,
    });
  });

  it("celebrate a finished deck at its own level, and again only at gold", () => {
    const lift = (
      name: string,
      forget: (key: string) => boolean,
      also: Record<string, number> = {},
    ) => {
      const s = build(name);
      const sum = journeySummary(
        s,
        content.catalog,
        content.stations!,
        content.awards!,
        localDay(NOW),
      );
      const seen = Object.fromEntries(
        Object.entries(reachedSeen(s, content, NOW)).filter(
          ([k]) => !forget(k),
        ),
      );
      const j = { progress: s, today: localDay(NOW), ...sum } as Journey;
      return nextLift(j, content, { ...seen, ...also });
    };
    const deck = (k: string) => k.startsWith("deck:genesis");
    expect(lift("genesis-deck-bronze", deck)).toMatchObject({
      kind: "deck",
      won: "bronze",
      keys: ["deck:genesis:open"],
    });
    expect(lift("genesis-deck-bronze", () => false)).toBeNull();
    // seen when it was complete, and now gold
    expect(
      lift("genesis-deck", deck, { "deck:genesis:open": NOW }),
    ).toMatchObject({
      kind: "deck",
      won: "gold",
      keys: ["deck:genesis", "deck:genesis:open"],
    });
  });

  it("count a finished weaving as already watched", () => {
    const seen = (name: string) =>
      Object.keys(reachedSeen(build(name), content, NOW)).filter((k) =>
        k.startsWith("weaving:"),
      );
    expect(seen("abraham-folio-half")).toHaveLength(2);
    expect(seen("abraham-folio-drawn")).toContain("weaving:abraham");
  });

  it("land with nothing left to celebrate, unless they ask for it", () => {
    const today = localDay(NOW);
    const due = (name: string) => {
      const s = build(name);
      const seen = reachedSeen(s, content, NOW);
      const sum = journeySummary(
        s,
        content.catalog,
        content.stations!,
        content.awards!,
        today,
      );
      const j = { progress: s, today, ...sum } as Journey;
      return {
        lift: nextLift(j, content, seen),
        stations: reachedKeys(sum, content.stations!).filter(
          (k) => !(k in seen),
        ),
      };
    };
    for (const name of ["torah-seals", "genesis-deck", "passport-sealed"])
      expect(due(name)).toEqual({ lift: null, stations: [] });
  });
});
