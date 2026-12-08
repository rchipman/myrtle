import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_PREFS,
  PREFS_KEY,
  _resetPrefsForTests,
  NAME_MAX,
  choosePrefs,
  cleanName,
  dismissFirstVisit,
  getPrefs,
  hasAnswered,
  parsePrefs,
  setAiArt,
  setName,
} from "./prefs";

describe("cleanName", () => {
  it("trims, collapses spaces and treats empty as no name", () => {
    expect(cleanName("  Rob   C ")).toBe("Rob C");
    expect(cleanName("   ")).toBeNull();
    expect(cleanName(42)).toBeNull();
  });
  it("drops control and direction-override characters, keeps joiners", () => {
    expect(cleanName("Ro\u0000b\u202E")).toBe("Ro b");
    expect(cleanName("می\u200Cخواهم")).toBe("می\u200Cخواهم");
  });
  it("cuts long names by character, not by code unit", () => {
    expect(Array.from(cleanName("😀".repeat(50))!)).toHaveLength(NAME_MAX);
  });
});

describe("parsePrefs", () => {
  it("defaults to nothing chosen", () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(parsePrefs("{oops")).toEqual(DEFAULT_PREFS);
    expect(parsePrefs("[]")).toEqual(DEFAULT_PREFS);
    expect(hasAnswered(DEFAULT_PREFS)).toBe(false);
  });
  it("keeps good fields and drops bad ones, one by one", () => {
    expect(
      parsePrefs(
        JSON.stringify({ mode: "path", familiarity: "expert", chosenAt: 5 }),
      ),
    ).toEqual({
      mode: "path",
      familiarity: null,
      chosenAt: 5,
      dismissedAt: null,
      name: null,
      aiArt: "all",
    });
    expect(parsePrefs(JSON.stringify({ chosenAt: -1 })).chosenAt).toBeNull();
    expect(parsePrefs(JSON.stringify({ aiArt: false })).aiArt).toBe("off");
    expect(parsePrefs(JSON.stringify({ aiArt: "sketches" })).aiArt).toBe(
      "sketches",
    );
    expect(parsePrefs(JSON.stringify({ aiArt: "no" })).aiArt).toBe("all");
  });
});

describe("prefs store", () => {
  let data: Map<string, string>;
  beforeEach(() => {
    data = new Map();
    const g = globalThis as Record<string, unknown>;
    g.localStorage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    };
    g.window = { dispatchEvent: () => true };
    g.Event = class {
      constructor(public type: string) {}
    };
    _resetPrefsForTests();
  });
  afterEach(() => {
    const g = globalThis as Record<string, unknown>;
    delete g.localStorage;
    delete g.window;
  });

  it("sets, keeps and clears the name without touching the rest", () => {
    choosePrefs({ mode: "path" }, 100);
    setName("  Rob ");
    expect(getPrefs().name).toBe("Rob");
    expect(getPrefs().mode).toBe("path");
    expect(JSON.parse(data.get(PREFS_KEY)!).name).toBe("Rob");
    setName("");
    expect(getPrefs().name).toBeNull();
  });

  it("records a choice and keeps the other field", () => {
    choosePrefs({ familiarity: "new" }, 100);
    expect(hasAnswered(getPrefs())).toBe(false);
    choosePrefs({ mode: "explore" }, 200);
    expect(hasAnswered(getPrefs())).toBe(true);
    expect(getPrefs()).toEqual({
      mode: "explore",
      familiarity: "new",
      chosenAt: 200,
      dismissedAt: null,
      name: null,
      aiArt: "all",
    });
    expect(JSON.parse(data.get(PREFS_KEY)!).mode).toBe("explore");
  });
  it("turns AI art off and back on, keeping the rest", () => {
    setName("Rob");
    setAiArt("off");
    expect(getPrefs().aiArt).toBe("off");
    expect(getPrefs().name).toBe("Rob");
    setAiArt("all");
    expect(getPrefs().aiArt).toBe("all");
  });
  it("remembers a dismissal without a choice", () => {
    dismissFirstVisit(300);
    expect(hasAnswered(getPrefs())).toBe(true);
    expect(getPrefs().mode).toBeNull();
  });
});
