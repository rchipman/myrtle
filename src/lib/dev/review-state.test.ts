import { describe, expect, it } from "vitest";
import { bookTestStanding } from "@/lib/progress/chapters";
import { localDay } from "@/lib/progress/dates";
import { collectedCards } from "@/lib/progress/milestones";
import { PROGRESS_KEY } from "@/lib/progress/model";
import { pathProgress, type PathInfo } from "@/lib/progress/path";
import { pathTestStanding } from "@/lib/progress/path-test";
import {
  activeDays,
  bibleBookProgress,
  booksReflectedOn,
  readerMode,
  streaks,
  type Catalog,
} from "@/lib/progress/rules";
import { PREFS_KEY } from "@/lib/prefs";
import {
  REVIEW_ACTIVE_KEY,
  REVIEW_SAVED_KEY,
  activeReview,
  applyPresets,
  buildRecipe,
  restoreOwnReading,
  type RecipeContent,
} from "./review-state";
import { safeTarget } from "./review-presets";

const NOW = new Date(2026, 11, 15, 9, 30).getTime();

const card = (idea: string) => ({
  idea,
  quiz: `${idea}-quiz`,
  questions: ["q1", "q2"],
});
const CATALOG: Catalog = {
  books: [
    {
      id: "genesis",
      title: "Genesis",
      ideas: ["creation", "fall", "flood", "babel"],
      questions: [],
      cards: [card("creation"), card("fall"), card("flood")],
      chapters: [
        { chapter: 1, quiz: "genesis-1", questions: ["a", "b"] },
        { chapter: 2, quiz: "genesis-2", questions: ["a"] },
      ],
    },
  ],
};
const PATH: PathInfo = {
  id: "whole-story",
  title: "The Whole Story",
  summary: "",
  sessions: [
    {
      id: "s1",
      title: "One",
      era: "creation",
      minutes: 10,
      ideas: ["creation", "fall"],
      cards: [card("creation"), card("fall")],
    },
    {
      id: "s2",
      title: "Two",
      era: "creation",
      minutes: 10,
      ideas: ["flood"],
      cards: [card("flood")],
    },
    {
      id: "s3",
      title: "Three",
      era: "creation",
      minutes: 10,
      ideas: ["babel"],
      cards: [],
    },
  ],
};
const CONTENT: RecipeContent = { catalog: CATALOG, paths: [PATH] };

describe("buildRecipe", () => {
  it("reads the first chapters, and all of them earns the book's stamp", () => {
    const half = buildRecipe({ chapters: { genesis: 25 } }, CONTENT, NOW);
    expect(half.chapters).toHaveLength(25);
    const all = buildRecipe({ chapters: { genesis: "all" } }, CONTENT, NOW);
    expect(
      bibleBookProgress(all).find((b) => b.id === "genesis")?.complete,
    ).toBe(true);
  });

  it("reads ideas, collects cards by answering and takes Explorer cards", () => {
    const s = buildRecipe(
      {
        ideas: { genesis: 2 },
        cards: { genesis: 2 },
        takes: { genesis: "all" },
      },
      CONTENT,
      NOW,
    );
    expect(s.reads.map((r) => r.idea)).toEqual(["creation", "fall"]);
    const got = collectedCards(s, CATALOG);
    expect(
      got
        .filter((c) => !c.explorer)
        .map((c) => c.idea)
        .sort(),
    ).toEqual(["creation", "fall"]);
    expect(got.find((c) => c.idea === "flood")?.explorer).toBe(true);
  });

  it("spreads activity over the days asked for, a streak up to today", () => {
    const s = buildRecipe({ days: 5, chapters: { genesis: 20 } }, CONTENT, NOW);
    expect(streaks(activeDays(s), localDay(NOW)).current).toBe(5);
    expect(Math.max(...s.chapters.map((c) => c.at))).toBeLessThan(NOW);
  });

  it("passes the book test at the tier asked, for a Scholar's seal", () => {
    for (const tier of ["gold", "silver", "bronze"] as const) {
      const s = buildRecipe(
        { mode: "scholar", bookTest: { genesis: tier } },
        CONTENT,
        NOW,
      );
      expect(readerMode(s)).toBe("scholar");
      expect(
        bookTestStanding(s, "genesis", CATALOG.books[0].chapters!).tier,
      ).toBe(tier);
      expect(
        bibleBookProgress(s).find((b) => b.id === "genesis")?.complete,
      ).toBe(true);
    }
  });

  it("reflects on a book", () => {
    const s = buildRecipe({ reflect: ["genesis"] }, CONTENT, NOW);
    expect(booksReflectedOn(s).has("genesis")).toBe(true);
  });

  it("walks a path's steps, and the path test seals a finished one", () => {
    const two = buildRecipe({ paths: { "whole-story": 2 } }, CONTENT, NOW);
    expect(pathProgress(two, PATH).completed).toBe(2);
    const sealed = buildRecipe(
      { mode: "scholar", pathTest: { "whole-story": "silver" } },
      CONTENT,
      NOW,
    );
    expect(pathProgress(sealed, PATH).finished).toBe(true);
    expect(pathTestStanding(sealed, PATH).tier).toBe("silver");
  });

  it("names what it can't find", () => {
    expect(() => buildRecipe({ ideas: { exodus: 1 } }, CONTENT, NOW)).toThrow(
      /exodus/,
    );
    expect(() => buildRecipe({ paths: { nowhere: 1 } }, CONTENT, NOW)).toThrow(
      /nowhere/,
    );
  });
});

function fakeStorage(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return {
    map: m,
    get length() {
      return m.size;
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  } as Storage & { map: Map<string, string> };
}

describe("applying presets and going back", () => {
  const ROBS = {
    [PROGRESS_KEY]:
      '{"v":1,"reads":[],"answers":[],"lastViewed":null,"seen":{"x":1}}',
    "myrtle-theme": "parchment",
    "myrtle:read-scene": "on",
    "unrelated-key": "kept",
  };

  it("sets Rob's reading aside, applies the preset, and restores exactly", () => {
    const st = fakeStorage(ROBS);
    applyPresets(
      st,
      [
        {
          name: "mid",
          shows: "",
          recipe: { chapters: { genesis: 3 } },
          storage: { "myrtle-translation": "KJV" },
        },
      ],
      CONTENT,
      NOW,
    );
    expect(JSON.parse(st.getItem(PROGRESS_KEY)!).chapters).toHaveLength(3);
    expect(st.getItem("myrtle-theme")).toBeNull();
    expect(st.getItem("myrtle-translation")).toBe("KJV");
    expect(JSON.parse(st.getItem(PREFS_KEY)!).chosenAt).toBe(NOW);
    expect(activeReview(st)?.presets).toEqual(["mid"]);

    expect(restoreOwnReading(st)).toBe(true);
    expect(Object.fromEntries(st.map)).toEqual(ROBS);
  });

  it("keeps the first saved copy when a second preset is applied", () => {
    const st = fakeStorage(ROBS);
    applyPresets(
      st,
      [{ name: "a", shows: "", recipe: { chapters: { genesis: 1 } } }],
      CONTENT,
      NOW,
    );
    applyPresets(
      st,
      [{ name: "b", shows: "", prefs: { hideNudity: true } }],
      CONTENT,
      NOW + 1,
    );
    expect(activeReview(st)?.presets).toEqual(["b"]);
    expect(st.getItem(PROGRESS_KEY)).toBeNull();
    restoreOwnReading(st);
    expect(Object.fromEntries(st.map)).toEqual(ROBS);
    expect(st.getItem(REVIEW_SAVED_KEY)).toBeNull();
    expect(st.getItem(REVIEW_ACTIVE_KEY)).toBeNull();
  });

  it("layers a list of presets in order", () => {
    const st = fakeStorage();
    applyPresets(
      st,
      [
        {
          name: "a",
          shows: "",
          recipe: { chapters: { genesis: 2 } },
          prefs: { aiArt: "off" },
        },
        {
          name: "b",
          shows: "",
          recipe: { ideas: { genesis: 1 } },
          prefs: { hideNudity: true },
        },
      ],
      CONTENT,
      NOW,
    );
    const p = JSON.parse(st.getItem(PROGRESS_KEY)!);
    expect(p.chapters).toHaveLength(2);
    expect(p.reads).toHaveLength(1);
    expect(JSON.parse(st.getItem(PREFS_KEY)!)).toMatchObject({
      aiArt: "off",
      hideNudity: true,
    });
  });

  it("leaves the welcome to come for a first visit", () => {
    const st = fakeStorage();
    applyPresets(st, [{ name: "new", shows: "", welcome: true }], CONTENT, NOW);
    expect(st.getItem(PREFS_KEY)).toBeNull();
    expect(st.getItem(PROGRESS_KEY)).toBeNull();
  });
});

describe("safeTarget", () => {
  it("lands on site paths only", () => {
    expect(safeTarget("/read/genesis/3")).toBe("/read/genesis/3");
    expect(safeTarget("//evil.example")).toBe("/");
    expect(safeTarget("https://evil.example")).toBe("/");
    expect(safeTarget(undefined)).toBe("/");
  });
});
