import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_PREFS,
  PREFS_KEY,
  _resetPrefsForTests,
  choosePrefs,
  dismissFirstVisit,
  getPrefs,
  hasAnswered,
  parsePrefs,
} from "./prefs";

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
    });
    expect(parsePrefs(JSON.stringify({ chosenAt: -1 })).chosenAt).toBeNull();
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
    });
    expect(JSON.parse(data.get(PREFS_KEY)!).mode).toBe("explore");
  });
  it("remembers a dismissal without a choice", () => {
    dismissFirstVisit(300);
    expect(hasAnswered(getPrefs())).toBe(true);
    expect(getPrefs().mode).toBeNull();
  });
});
